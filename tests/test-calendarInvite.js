'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');

const CalendarInvite = require('../public/js/calendarInvite.js');

const root = path.join(__dirname, '..');
const clientSource = fs.readFileSync(path.join(root, 'public/js/client.js'), 'utf8');
const clientHtml = fs.readFileSync(path.join(root, 'public/views/client.html'), 'utf8');

// Intl uses thin / narrow no-break spaces around the range dash and before AM/PM.
const plain = (text) => text.replace(/[\u2009\u202f\u00a0]/g, ' ');

describe('calendarInvite', () => {
    describe('parseDuration', () => {
        it('accepts whole minutes between 1 and 1440', () => {
            assert.equal(CalendarInvite.parseDuration('1'), 1);
            assert.equal(CalendarInvite.parseDuration(' 60 '), 60);
            assert.equal(CalendarInvite.parseDuration(1440), 1440);
        });

        it('rejects out of range or non-integer values', () => {
            for (const value of ['0', '1441', '-5', '1.5', 'abc', '', null, undefined]) {
                assert.equal(CalendarInvite.parseDuration(value), null, String(value));
            }
        });
    });

    describe('getDefaultStart', () => {
        const at = (time) => new Date(`2026-11-18T${time}:00`);
        const hhmm = (date) => date.toTimeString().slice(0, 5);

        it('rounds up to the next half hour at least 15 minutes ahead', () => {
            assert.equal(hhmm(CalendarInvite.getDefaultStart(at('09:00'))), '09:30');
            assert.equal(hhmm(CalendarInvite.getDefaultStart(at('09:10'))), '09:30');
            assert.equal(hhmm(CalendarInvite.getDefaultStart(at('09:16'))), '10:00');
            assert.equal(hhmm(CalendarInvite.getDefaultStart(at('09:45'))), '10:00');
        });

        it('rolls over to the next day', () => {
            const start = CalendarInvite.getDefaultStart(at('23:50'));
            assert.equal(start.getDate(), 19);
            assert.equal(hhmm(start), '00:30');
        });
    });

    describe('buildIcs', () => {
        const start = new Date(Date.UTC(2026, 10, 20, 13, 30));
        const now = new Date(Date.UTC(2026, 10, 18, 8, 0, 5));

        it('builds a valid VEVENT with UTC times and CRLF line endings', () => {
            const ics = CalendarInvite.buildIcs({
                title: 'MiroTalk P2P meeting: room',
                description: 'Click to join: https://p2p.mirotalk.com/join/room\nPassword: a,b;c',
                url: 'https://p2p.mirotalk.com/join/room',
                start,
                durationMinutes: 45,
                uid: 'uid-1@example.com',
                now,
            });
            assert.ok(ics.endsWith('\r\n'));
            assert.ok(!/[^\r]\n/.test(ics), 'all line breaks must be CRLF');
            const unfolded = ics.replace(/\r\n /g, '');
            assert.match(
                unfolded,
                /^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\nPRODID:-\/\/MiroTalk P2P\/\/Meeting Invite\/\/EN\r\n/
            );
            assert.match(unfolded, /\r\nUID:uid-1@example\.com\r\n/);
            assert.match(unfolded, /\r\nDTSTAMP:20261118T080005Z\r\n/);
            assert.match(unfolded, /\r\nDTSTART:20261120T133000Z\r\n/);
            assert.match(unfolded, /\r\nDTEND:20261120T141500Z\r\n/);
            assert.match(unfolded, /\r\nSUMMARY:MiroTalk P2P meeting: room\r\n/);
            assert.match(
                unfolded,
                /\r\nDESCRIPTION:Click to join: https:\/\/p2p\.mirotalk\.com\/join\/room\\nPassword: a\\,b\\;c\r\n/
            );
            assert.match(unfolded, /\r\nURL:https:\/\/p2p\.mirotalk\.com\/join\/room\r\n/);
            assert.match(
                unfolded,
                /BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:MiroTalk P2P meeting: room\r\nTRIGGER:-PT10M\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n$/
            );
        });

        it('throws on invalid start or duration', () => {
            assert.throws(() => CalendarInvite.buildIcs({ title: 't', start: new Date('x'), durationMinutes: 30 }));
            assert.throws(() => CalendarInvite.buildIcs({ title: 't', start, durationMinutes: 0 }));
        });
    });

    describe('foldLine', () => {
        it('folds lines to 75 octets without splitting multi-byte characters', () => {
            const line = 'SUMMARY:' + 'é'.repeat(80);
            const parts = CalendarInvite.foldLine(line).split('\r\n');
            assert.ok(parts.length > 1);
            parts.forEach((part) => assert.ok(Buffer.byteLength(part, 'utf8') <= 75));
            assert.equal(parts.map((part, i) => (i ? part.slice(1) : part)).join(''), line);
        });
    });

    describe('toFileName', () => {
        it('produces a safe .ics file name', () => {
            assert.equal(CalendarInvite.toFileName('my room/../x'), 'my_room_x.ics');
            assert.equal(CalendarInvite.toFileName(''), 'meeting.ics');
        });
    });

    describe('time zones', () => {
        it('converts a wall-clock time in a time zone to UTC and back', () => {
            const start = CalendarInvite.zonedTimeToUtc('2026-12-21', '04:00', 'Europe/Rome');
            assert.equal(start.toISOString(), '2026-12-21T03:00:00.000Z');
            assert.deepEqual(CalendarInvite.utcToZonedParts(start, 'Europe/Rome'), {
                date: '2026-12-21',
                time: '04:00',
            });
            assert.deepEqual(CalendarInvite.utcToZonedParts(start, 'America/New_York'), {
                date: '2026-12-20',
                time: '22:00',
            });
        });

        it('uses the offset in effect on the meeting date (DST)', () => {
            assert.equal(
                CalendarInvite.zonedTimeToUtc('2026-07-01', '12:00', 'Europe/Rome').toISOString(),
                '2026-07-01T10:00:00.000Z'
            );
            assert.equal(CalendarInvite.formatTimeZone('Europe/Rome', Date.UTC(2026, 6, 1)), 'Europe/Rome (GMT+02:00)');
            assert.equal(CalendarInvite.formatTimeZone('UTC', Date.UTC(2026, 11, 1)), 'UTC (GMT+00:00)');
        });

        it('moves a time skipped by daylight saving forward', () => {
            // Clocks in Rome jump from 02:00 to 03:00 on 29 March 2026.
            assert.equal(
                CalendarInvite.zonedTimeToUtc('2026-03-29', '02:30', 'Europe/Rome').toISOString(),
                '2026-03-29T01:30:00.000Z'
            );
        });

        it('rejects incomplete or impossible dates and unknown time zones', () => {
            assert.equal(CalendarInvite.zonedTimeToUtc('', '10:00', 'UTC'), null);
            assert.equal(CalendarInvite.zonedTimeToUtc('2026-02-30', '10:00', 'UTC'), null);
            assert.equal(CalendarInvite.zonedTimeToUtc('2026-11-18', '25:00', 'UTC'), null);
            assert.equal(CalendarInvite.zonedTimeToUtc('2026-11-18', '10:00', 'Mars/Base'), null);
        });
    });

    describe('meeting text and links', () => {
        const start = new Date(Date.UTC(2026, 11, 21, 3, 0));
        const meeting = {
            title: 'Meeting: bright-river',
            start,
            end: new Date(start.getTime() + 60 * 60 * 1000),
            timeZone: 'Europe/Rome',
            url: 'https://p2p.mirotalk.com/join/bright-river',
            hour12: true,
        };

        it('formats the meeting time range in its time zone', () => {
            assert.equal(plain(CalendarInvite.formatMeetingTime(meeting)), 'Monday, December 21, 2026, 4:00 – 5:00 AM');
            assert.throws(() => CalendarInvite.formatMeetingTime({ ...meeting, end: start }), /Invalid meeting time/);
        });

        it('builds the invitation text with the password only when set', () => {
            assert.equal(
                plain(CalendarInvite.buildInvitationText(meeting)),
                [
                    "You're invited to a MiroTalk P2P meeting.",
                    '',
                    'Meeting: bright-river',
                    'Monday, December 21, 2026, 4:00 – 5:00 AM',
                    'Time zone: Europe/Rome (GMT+01:00)',
                    '',
                    'Join the meeting:',
                    'https://p2p.mirotalk.com/join/bright-river',
                ].join('\n')
            );
            assert.ok(
                CalendarInvite.buildInvitationText({ ...meeting, password: 'p4ss' }).endsWith('\n\nPassword: p4ss')
            );
        });

        it('builds Google and Outlook calendar links in UTC with %20 spaces', () => {
            const google = new URL(CalendarInvite.googleCalendarUrl({ ...meeting, description: 'Join now' }));
            assert.equal(google.searchParams.get('dates'), '20261221T030000Z/20261221T040000Z');
            assert.equal(google.searchParams.get('ctz'), 'Europe/Rome');
            assert.equal(google.searchParams.get('details'), 'Join now');
            assert.ok(!google.search.includes('+'));

            const outlook = new URL(CalendarInvite.outlookCalendarUrl(meeting));
            assert.equal(outlook.searchParams.get('startdt'), '2026-12-21T03:00:00Z');
            assert.equal(outlook.searchParams.get('enddt'), '2026-12-21T04:00:00Z');
            assert.equal(outlook.searchParams.get('location'), meeting.url);
        });
    });

    describe('emails', () => {
        it('splits, unwraps and dedupes addresses and reports invalid ones', () => {
            assert.deepEqual(
                CalendarInvite.parseEmails('Ann Lee <ann@example.com>; bob@example.com,\nANN@example.com  nope'),
                { valid: ['ann@example.com', 'bob@example.com'], invalid: ['nope'] }
            );
        });

        it('builds a mailto link with recipients, subject and body', () => {
            assert.equal(
                CalendarInvite.mailtoUrl({ to: ['a+b@x.com', 'c@y.org'], subject: 'Hi there', body: 'Line 1\nLine 2' }),
                'mailto:a%2Bb@x.com,c@y.org?subject=Hi%20there&body=Line%201%0ALine%202'
            );
        });
    });

    describe('client integration', () => {
        it('loads calendarInvite.js before client.js', () => {
            const calendarIndex = clientHtml.indexOf('src="../js/calendarInvite.js"');
            assert.ok(calendarIndex > 0);
            assert.ok(calendarIndex < clientHtml.indexOf('src="../js/client.js"'));
        });

        it('wires the participants email invite button to the invite people dialog', () => {
            assert.match(clientHtml, /id="participantsEmailInviteBtn"/);
            assert.match(
                clientSource,
                /participantsEmailInviteBtn\.addEventListener\('click', \(\) => \{\s*shareRoomByEmail\(\);/
            );
            assert.match(clientHtml, /<template id="tpl-invite-people">/);
            assert.match(clientSource, /html: renderRoomTemplate\('tpl-invite-people'\)/);
        });
    });
});
