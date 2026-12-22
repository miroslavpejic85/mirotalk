'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const CalendarInvite = require('../public/js/calendarInvite.js');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

describe('inviteLink', () => {
    describe('customize room page', () => {
        const pageHtml = read('public/views/customizeRoom.html');
        const pageSource = read('public/js/customizeRoom.js');
        let dom, document, copied, shared, qr;

        const el = (id) => document.getElementById(id);
        const set = (id, value) => {
            el(id).value = value;
            el(id).dispatchEvent(new dom.window.Event('input', { bubbles: true }));
        };
        const click = async (id) => {
            el(id).click();
            await new Promise((resolve) => setTimeout(resolve, 0));
        };

        beforeEach(async () => {
            dom = new JSDOM(pageHtml, { url: 'https://meet.example/customizeRoom', runScripts: 'outside-only' });
            const { window } = dom;
            document = window.document;
            Object.defineProperty(window, 'isSecureContext', { value: true });
            Object.defineProperty(window.navigator, 'clipboard', {
                value: { writeText: async (text) => (copied = text) },
            });
            window.navigator.share = async (data) => (shared = data.url);
            window.QRCode = function () {
                this.clear = () => {};
                this.makeCode = (text) => (qr = text);
            };
            copied = shared = qr = null;
            if (document.readyState === 'loading') {
                await new Promise((resolve) => document.addEventListener('DOMContentLoaded', resolve));
            }
            window.eval(pageSource);
            document.dispatchEvent(new window.Event('DOMContentLoaded'));
            set('name', 'Miroslav');
            set('avatar', 'https://example.com/me.png');
            set('token', 'presenter-token');
            set('duration', '00:30:00');
        });

        afterEach(() => dom.window.close());

        it('keeps name, avatar, token and personal settings out of every shared link', async () => {
            set('room', 'my-room');
            await click('crCopy');
            await click('crShare');

            const expected = 'https://meet.example/join/my-room';
            assert.deepEqual([el('crPreviewUrl').value, copied, shared, qr], Array(4).fill(expected));
        });

        it('keeps a chosen noise suppression state and encodes the room name', () => {
            set('noiseSuppression', '0');
            set('room', 'Design sync 100%');
            assert.equal(
                el('crPreviewUrl').value,
                'https://meet.example/join/Design%20sync%20100%25?noiseSuppression=0'
            );
        });

        it('copies every setting only with the personal link button', async () => {
            assert.equal(el('crCopyPersonal').disabled, true);
            set('room', 'my-room');
            el('video').checked = false;
            await click('crCopyPersonal');

            const url = new URL(copied);
            assert.equal(url.pathname, '/join');
            const { room, name, token, audio, video, duration } = Object.fromEntries(url.searchParams);
            assert.deepEqual(
                [room, name, token, audio, video, duration],
                ['my-room', 'Miroslav', 'presenter-token', '1', '0', '00:30:00']
            );
        });
    });

    describe('in-room invites', () => {
        const clientSource = read('public/js/client.js');
        const clientHtml = read('public/views/client.html');
        let dom;

        const getFunction = (name) => {
            const start = clientSource.indexOf(`function ${name}(`);
            const end = clientSource.indexOf('\n}\n', start);
            assert.ok(start > -1 && end > start, `${name} must exist in client.js`);
            return clientSource.slice(start, end + 2);
        };

        function load({ locked, password }) {
            const template = new JSDOM(clientHtml).window.document.getElementById('tpl-invite-people');
            dom = new JSDOM(`<div id="popup">${template.innerHTML}</div>`);
            const popup = dom.window.document.getElementById('popup');
            const functions = [
                'getInvitePassword',
                'getInviteText',
                'translateDialogText',
                'getDefaultInviteTitle',
                'readInviteMeeting',
                'getInviteMeetingError',
                'getInvitePickerField',
                'getInviteLocale',
                'updateInvitePeople',
            ];
            const api = new Function(
                'CalendarInvite',
                'window',
                `const INVITE_DEFAULT_DURATION = 60, roomId = 'my-room';
                const getRoomURL = () => 'https://meet.example/join/my-room', isLocaleHour12 = () => false;
                const isRoomLocked = ${locked}, thisRoomPassword = ${JSON.stringify(password)};
                ${functions.map(getFunction).join('\n')}
                return { getInviteText, updateInvitePeople };`
            )(CalendarInvite, dom.window);
            popup.querySelector('#invitePeopleTimeZone').add(new dom.window.Option('UTC', 'UTC'));
            popup.querySelector('#invitePeopleDate').value = '2099-01-01';
            popup.querySelector('#invitePeopleTime').value = '10:00';
            return { ...api, popup, $: (id) => popup.querySelector(`#${id}`) };
        }

        afterEach(() => dom.window.close());

        it('adds the password to the invitation only when the host opts in', () => {
            const { getInviteText, updateInvitePeople, popup, $ } = load({ locked: true, password: 's3cret' });
            assert.doesNotMatch(getInviteText(), /s3cret/);

            const meeting = updateInvitePeople(popup);
            assert.equal($('invitePeoplePassword').hidden, false);
            assert.doesNotMatch(meeting.description, /s3cret/);
            assert.doesNotMatch($('invitePeopleGoogle').href + $('invitePeopleOutlook').href, /s3cret/);

            $('invitePeopleIncludePassword').checked = true;
            assert.match(updateInvitePeople(popup).description, /Password: s3cret$/);
            assert.match($('invitePeopleGoogle').href, /s3cret/);
        });

        it('hides the option and ignores an old password when the room is unlocked', () => {
            const { updateInvitePeople, popup, $ } = load({ locked: false, password: 'old' });
            $('invitePeopleIncludePassword').checked = true;
            assert.doesNotMatch(updateInvitePeople(popup).description, /old/);
            assert.equal($('invitePeoplePassword').hidden, true);
        });
    });
});
