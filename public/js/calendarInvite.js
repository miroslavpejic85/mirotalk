'use strict';

// Builds RFC 5545 iCalendar (.ics) meeting invites in the browser. Pure (no DOM): browser + Node tests.

(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.CalendarInvite = api;
})(typeof self !== 'undefined' ? self : this, function () {
    const CRLF = '\r\n';
    const MAX_LINE_OCTETS = 75;
    const MAX_DURATION_MINUTES = 24 * 60;

    function parseDuration(value) {
        const text = String(value ?? '').trim();
        if (!/^\d+$/.test(text)) return null;
        const minutes = Number(text);
        return minutes >= 1 && minutes <= MAX_DURATION_MINUTES ? minutes : null;
    }

    const pad = (n, size = 2) => String(n).padStart(size, '0');

    function isValidTimeZone(timeZone) {
        if (typeof timeZone !== 'string' || !timeZone) return false;
        try {
            new Intl.DateTimeFormat('en', { timeZone });
            return true;
        } catch {
            return false;
        }
    }

    function localTimeZone() {
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        return isValidTimeZone(zone) ? zone : 'UTC';
    }

    // Every IANA time zone the browser knows, always including `extra` (the browser's own zone may be an
    // alias missing from the list, e.g. Asia/Calcutta).
    function timeZones(extra = []) {
        const known = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
        return [...new Set([...known, 'UTC', ...extra.filter(isValidTimeZone)])].sort();
    }

    const offsetFormats = new Map();

    // Offset of the time zone from UTC at `ts` (epoch ms), in ms, positive east of Greenwich.
    function timeZoneOffset(ts, timeZone) {
        let format = offsetFormats.get(timeZone);
        if (!format) {
            format = new Intl.DateTimeFormat('en-US', {
                timeZone,
                hourCycle: 'h23',
                year: 'numeric',
                month: 'numeric',
                day: 'numeric',
                hour: 'numeric',
                minute: 'numeric',
                second: 'numeric',
            });
            offsetFormats.set(timeZone, format);
        }
        const parts = {};
        format.formatToParts(ts).forEach(({ type, value }) => (parts[type] = Number(value)));
        const wall = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
        return wall - (ts - (((ts % 1000) + 1000) % 1000));
    }

    // "GMT+05:30", "GMT-08:00" or "GMT+00:00".
    function gmtOffset(ts, timeZone) {
        const minutes = Math.round(timeZoneOffset(ts, timeZone) / 60000);
        const abs = Math.abs(minutes);
        return `GMT${minutes < 0 ? '-' : '+'}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
    }

    // "Europe/Rome (GMT+01:00)"
    function formatTimeZone(timeZone, ts) {
        return `${timeZone.replace(/_/g, ' ')} (${gmtOffset(ts, timeZone)})`;
    }

    // The instant (Date) of a wall-clock date ('YYYY-MM-DD') and time ('HH:MM') in a time zone, or null.
    // A time skipped by a daylight saving change moves forward, like calendars do.
    function zonedTimeToUtc(date, time, timeZone) {
        const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || ''));
        const t = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(String(time || ''));
        if (!d || !t || !isValidTimeZone(timeZone)) return null;
        const [year, month, day, hour, minute] = [d[1], d[2], d[3], t[1], t[2]].map(Number);
        if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return null;
        const wall = Date.UTC(year, month - 1, day, hour, minute);
        if (new Date(wall).getUTCDate() !== day) return null;
        // Guess with the offset at the wall time, then correct once; still different offsets mean a skipped time.
        const o1 = timeZoneOffset(wall, timeZone);
        const o2 = timeZoneOffset(wall - o1, timeZone);
        if (o1 === o2) return new Date(wall - o1);
        const o3 = timeZoneOffset(wall - o2, timeZone);
        return new Date(o2 === o3 ? wall - o2 : wall - Math.min(o2, o3));
    }

    // { date: 'YYYY-MM-DD', time: 'HH:MM' } of an instant in a time zone, for date and time inputs.
    function utcToZonedParts(date, timeZone) {
        const ts = date.getTime();
        const wall = new Date(ts + timeZoneOffset(ts, timeZone));
        return {
            date: `${pad(wall.getUTCFullYear(), 4)}-${pad(wall.getUTCMonth() + 1)}-${pad(wall.getUTCDate())}`,
            time: `${pad(wall.getUTCHours())}:${pad(wall.getUTCMinutes())}`,
        };
    }

    // Next local half hour, at least 15 minutes ahead, used to prefill the meeting start.
    function getDefaultStart(now = new Date()) {
        const start = new Date(now.getTime() + 15 * 60 * 1000);
        const minutes = start.getMinutes() + start.getSeconds() / 60 + start.getMilliseconds() / 60000;
        start.setMinutes(Math.ceil(minutes / 30) * 30, 0, 0);
        return start;
    }

    function toUtcStamp(date) {
        return date
            .toISOString()
            .replace(/[-:]/g, '')
            .replace(/\.\d{3}/, '');
    }

    function escapeText(value) {
        return String(value ?? '')
            .replace(/\\/g, '\\\\')
            .replace(/;/g, '\\;')
            .replace(/,/g, '\\,')
            .replace(/\r\n|\r|\n/g, '\\n');
    }

    function utf8Length(codePoint) {
        if (codePoint < 0x80) return 1;
        if (codePoint < 0x800) return 2;
        if (codePoint < 0x10000) return 3;
        return 4;
    }

    // Folds lines longer than 75 octets without splitting multi-byte characters.
    function foldLine(line) {
        const parts = [];
        let current = '';
        let octets = 0;
        for (const char of line) {
            const size = utf8Length(char.codePointAt(0));
            if (octets + size > MAX_LINE_OCTETS) {
                parts.push(current);
                current = ' ';
                octets = 1;
            }
            current += char;
            octets += size;
        }
        parts.push(current);
        return parts.join(CRLF);
    }

    function createUid(domain = 'mirotalk') {
        const random = Math.random().toString(36).slice(2, 12);
        return `${Date.now().toString(36)}-${random}@${domain}`;
    }

    function buildIcs({
        title,
        description = '',
        url = '',
        start,
        durationMinutes,
        uid = createUid(),
        now = new Date(),
        productName = 'MiroTalk P2P',
    }) {
        if (!(start instanceof Date) || Number.isNaN(start.getTime())) {
            throw new Error('Invalid start date');
        }
        const duration = parseDuration(durationMinutes);
        if (!duration) {
            throw new Error('Invalid duration');
        }
        const end = new Date(start.getTime() + duration * 60 * 1000);

        const lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            `PRODID:-//${escapeText(productName)}//Meeting Invite//EN`,
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'BEGIN:VEVENT',
            `UID:${escapeText(uid)}`,
            `DTSTAMP:${toUtcStamp(now)}`,
            `DTSTART:${toUtcStamp(start)}`,
            `DTEND:${toUtcStamp(end)}`,
            `SUMMARY:${escapeText(title)}`,
        ];
        if (description) lines.push(`DESCRIPTION:${escapeText(description)}`);
        if (url) {
            lines.push(`URL:${String(url).replace(/[\r\n]/g, '')}`);
            lines.push(`LOCATION:${escapeText(url)}`);
        }
        lines.push('STATUS:CONFIRMED', 'TRANSP:OPAQUE');
        // Reminder 10 minutes before the meeting starts.
        lines.push(
            'BEGIN:VALARM',
            'ACTION:DISPLAY',
            `DESCRIPTION:${escapeText(title)}`,
            'TRIGGER:-PT10M',
            'END:VALARM'
        );
        lines.push('END:VEVENT', 'END:VCALENDAR');

        return lines.map(foldLine).join(CRLF) + CRLF;
    }

    function toFileName(name) {
        const safe = String(name || '')
            .replace(/[^\w-]+/g, '_')
            .replace(/^_+|_+$/g, '')
            .slice(0, 64);
        return `${safe || 'meeting'}.ics`;
    }

    // "45 minutes", "1 hour", "1.5 hours" in the UI language.
    function formatMinutes(minutes, locale = 'en-US') {
        const hours = minutes >= 60;
        const options = {
            style: 'unit',
            unit: hours ? 'hour' : 'minute',
            unitDisplay: 'long',
            maximumFractionDigits: 2,
        };
        const value = hours ? minutes / 60 : minutes;
        try {
            return new Intl.NumberFormat(locale, options).format(value);
        } catch {
            return new Intl.NumberFormat('en-US', options).format(value);
        }
    }

    // "Monday, December 21, 2026, 4:00 – 5:00 AM" in the meeting's time zone.
    function formatMeetingTime({ start, end, timeZone, hour12 }, locale = 'en-US') {
        if (!(start instanceof Date) || Number.isNaN(start.getTime()) || !(end instanceof Date) || end <= start) {
            throw new Error('Invalid meeting time');
        }
        const options = { dateStyle: 'full', timeStyle: 'short', timeZone: timeZone || localTimeZone() };
        if (typeof hour12 === 'boolean') options.hour12 = hour12;
        let format;
        try {
            format = new Intl.DateTimeFormat(locale, options);
        } catch {
            format = new Intl.DateTimeFormat('en-US', options);
        }
        return typeof format.formatRange === 'function'
            ? format.formatRange(start, end)
            : `${format.format(start)} – ${format.format(end)}`;
    }

    // Plain-text invitation: for the clipboard, the email body and the calendar event description.
    function buildInvitationText({ title, start, end, timeZone, url, password, hour12, productName = 'MiroTalk P2P' }) {
        const lines = [
            `You're invited to a ${productName} meeting.`,
            '',
            title,
            formatMeetingTime({ start, end, timeZone, hour12 }),
            `Time zone: ${formatTimeZone(timeZone, start.getTime())}`,
            '',
            'Join the meeting:',
            url,
        ];
        if (password) lines.push('', `Password: ${password}`);
        return lines.join('\n');
    }

    // Space as %20, not "+": some mail apps and Outlook show "+" literally.
    function toQuery(params) {
        return new URLSearchParams(params).toString().replace(/\+/g, '%20');
    }

    function googleCalendarUrl({ title, start, end, timeZone, url, description = '' }) {
        const params = toQuery({
            action: 'TEMPLATE',
            text: title,
            dates: `${toUtcStamp(start)}/${toUtcStamp(end)}`,
            ctz: timeZone,
            details: description,
            location: url,
        });
        return `https://calendar.google.com/calendar/render?${params}`;
    }

    // Outlook on the web (outlook.live.com sends work and school accounts on to Microsoft 365).
    function outlookCalendarUrl({ title, start, end, url, description = '' }) {
        const iso = (date) => date.toISOString().replace(/\.\d{3}Z$/, 'Z');
        const params = toQuery({
            path: '/calendar/action/compose',
            rru: 'addevent',
            subject: title,
            startdt: iso(start),
            enddt: iso(end),
            body: description,
            location: url,
        });
        return `https://outlook.live.com/calendar/0/deeplink/compose?${params}`;
    }

    const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]+$/;
    const EMAILS_MAX = 50;

    // Addresses separated by commas, semicolons, spaces or new lines ("Ann Lee <ann@example.com>" works too):
    // { valid: [unique addresses], invalid: [what isn't an address] }.
    function parseEmails(text) {
        const valid = new Map();
        const invalid = [];
        const tokens = String(text ?? '')
            .replace(/[^<>,;\n]*<([^<>]*)>/g, ' $1 ')
            .split(/[\s,;]+/)
            .filter(Boolean);
        for (const token of tokens) {
            const address = token.replace(/^mailto:/i, '');
            if (EMAIL.test(address) && address.length <= 254) {
                if (!valid.has(address.toLowerCase())) valid.set(address.toLowerCase(), address);
            } else invalid.push(token);
        }
        return { valid: [...valid.values()], invalid };
    }

    function mailtoUrl({ to = [], subject = '', body = '' }) {
        const recipients = to.map((address) => encodeURIComponent(address).replace(/%40/g, '@')).join(',');
        return `mailto:${recipients}?${toQuery({ subject, body })}`;
    }

    return {
        buildIcs,
        buildInvitationText,
        formatMeetingTime,
        formatMinutes,
        formatTimeZone,
        getDefaultStart,
        gmtOffset,
        googleCalendarUrl,
        isValidTimeZone,
        localTimeZone,
        mailtoUrl,
        outlookCalendarUrl,
        parseDuration,
        parseEmails,
        timeZones,
        utcToZonedParts,
        zonedTimeToUtc,
        escapeText,
        foldLine,
        toUtcStamp,
        toFileName,
        EMAILS_MAX,
        MAX_DURATION_MINUTES,
    };
});
