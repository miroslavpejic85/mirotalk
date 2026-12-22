'use strict';

/**
 * Custom Room page: build two URLs from the form settings.
 *
 * - Join URL: personal, all the settings below. Used by "Join room" and "Copy my personal link".
 * - Invite URL: safe to share, never the display name, avatar or token.
 *
 * Query params used by client.js:
 * - room, name, avatar, audio, video, screen, chat, hide, notify, duration, token, noiseSuppression (optional)
 */

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('customizeRoomForm');
    const errorEl = document.getElementById('crError');
    const statusEl = document.getElementById('crStatus');
    const previewEl = document.getElementById('crPreviewUrl');
    const copyBtn = document.getElementById('crCopy');
    const shareBtn = document.getElementById('crShare');
    const qrWrapEl = document.getElementById('crQrWrap');
    const qrEl = document.getElementById('crQr');
    const copyPersonalBtn = document.getElementById('crCopyPersonal');
    const randomRoomBtn = document.getElementById('crRandomRoom');

    const roomEl = document.getElementById('room');
    const nameEl = document.getElementById('name');
    const avatarEl = document.getElementById('avatar');
    const tokenEl = document.getElementById('token');

    const durationEl = document.getElementById('duration');
    const durationCustomEl = document.getElementById('durationCustom');
    const durationHoursEl = document.getElementById('durationHours');
    const durationMinutesEl = document.getElementById('durationMinutes');
    const noiseSuppressionEl = document.getElementById('noiseSuppression');

    const audioEl = document.getElementById('audio');
    const videoEl = document.getElementById('video');
    const screenEl = document.getElementById('screen');
    const chatEl = document.getElementById('chat');
    const hideEl = document.getElementById('hide');
    const notifyEl = document.getElementById('notify');

    // Reasonable defaults (matches the screenshot: audio/video on, others off)
    if (audioEl) audioEl.checked = true;
    if (videoEl) videoEl.checked = true;

    // Native translation (i18n.js) for runtime messages; English when it is not active.
    const t = (text) => window.i18n?.t?.(text, 'labels') ?? text;

    let qrCode = null;

    const setError = (msg) => {
        if (!errorEl) return;
        if (!msg) {
            errorEl.hidden = true;
            errorEl.textContent = '';
            return;
        }
        errorEl.hidden = false;
        errorEl.textContent = msg;
    };

    const setStatus = (msg) => {
        if (!statusEl) return;
        statusEl.textContent = msg || '';
    };

    const safe = (value) => {
        const v = (value ?? '').toString().trim();
        return typeof window.filterXSS === 'function' ? window.filterXSS(v) : v;
    };

    const boolToFlag = (checked) => (checked ? '1' : '0');

    const canWebShare = typeof navigator?.share === 'function';
    if (shareBtn) {
        shareBtn.hidden = !canWebShare;
    }

    const uuidv4 = () => {
        // Prefer native implementation when available.
        if (typeof crypto?.randomUUID === 'function') {
            return crypto.randomUUID();
        }
        // Fallback: RFC 4122 version 4 UUID using CSPRNG.
        const bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
        bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10
        const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
        return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    };

    const pad2 = (n) => String(n).padStart(2, '0');

    const parseDurationPart = (raw, max, errorMessage) => {
        const value = (raw ?? '').toString().trim();
        if (!value) return 0;
        if (!/^\d+$/.test(value) || Number(value) > max) {
            throw new Error(errorMessage);
        }
        return Number(value);
    };

    // Converts the duration select (or custom hours/minutes) to HH:MM:SS or 'unlimited'
    const getDuration = () => {
        const selected = durationEl?.value || 'unlimited';
        if (selected !== 'custom') {
            return /^\d{2}:\d{2}:\d{2}$/.test(selected) ? selected : 'unlimited';
        }
        const hours = parseDurationPart(
            durationHoursEl?.value,
            99,
            t('Duration hours must be a whole number between 0 and 99')
        );
        const minutes = parseDurationPart(
            durationMinutesEl?.value,
            59,
            t('Duration minutes must be a whole number between 0 and 59')
        );
        if (hours === 0 && minutes === 0) {
            throw new Error(t('Custom duration must be at least 1 minute'));
        }
        return `${pad2(hours)}:${pad2(minutes)}:00`;
    };

    const syncDurationCustom = (focus = false) => {
        if (!durationCustomEl) return;
        const isCustom = durationEl?.value === 'custom';
        durationCustomEl.hidden = !isCustom;
        if (focus && isCustom && !durationHoursEl?.value && !durationMinutesEl?.value) {
            durationHoursEl?.focus();
        }
    };

    const getRoom = () => {
        const room = safe(roomEl?.value);
        if (!room) {
            throw new Error(t('Room name is required'));
        }
        return room;
    };

    // Empty means use the server default
    const setNoiseSuppression = (url) => {
        const noiseSuppression = noiseSuppressionEl?.value;
        if (noiseSuppression === '0' || noiseSuppression === '1') {
            url.searchParams.set('noiseSuppression', noiseSuppression);
        }
    };

    // Same path as getJoinRoomPath (common.js)
    const buildInviteUrl = () => {
        const url = new URL(`/join/${encodeURIComponent(getRoom())}`, window.location.origin);
        setNoiseSuppression(url);
        return url;
    };

    const buildJoinUrl = () => {
        const room = getRoom();
        const name = safe(nameEl?.value) || 'random';
        const avatarRaw = safe(avatarEl?.value);
        const avatar = avatarRaw ? avatarRaw : '0';
        const token = safe(tokenEl?.value);
        const duration = getDuration();

        const url = new URL('/join', window.location.origin);
        url.searchParams.set('room', room);
        url.searchParams.set('name', name);
        url.searchParams.set('avatar', avatar);

        url.searchParams.set('audio', boolToFlag(!!audioEl?.checked));
        url.searchParams.set('video', boolToFlag(!!videoEl?.checked));
        url.searchParams.set('screen', boolToFlag(!!screenEl?.checked));
        url.searchParams.set('chat', boolToFlag(!!chatEl?.checked));
        url.searchParams.set('hide', boolToFlag(!!hideEl?.checked));
        url.searchParams.set('notify', boolToFlag(!!notifyEl?.checked));

        url.searchParams.set('duration', duration);

        setNoiseSuppression(url);

        if (token) url.searchParams.set('token', token);

        return url;
    };

    const getThemeColor = (name, fallback) => {
        try {
            const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
            return value || fallback;
        } catch {
            return fallback;
        }
    };

    const ensureQrCode = () => {
        if (!qrEl) return null;
        if (qrCode) return qrCode;
        if (typeof window.QRCode !== 'function') return null;

        // Prefer a standard dark-on-light QR for best scanning reliability.
        const colorDark = getThemeColor('--cr-bg-color', '#000000');
        const colorLight = getThemeColor('--cr-text', '#ffffff');

        const correctLevel = window.QRCode.CorrectLevel?.M;

        const options = {
            width: 180,
            height: 180,
            colorDark,
            colorLight,
        };

        if (correctLevel) {
            options.correctLevel = correctLevel;
        }

        qrCode = new window.QRCode(qrEl, options);

        return qrCode;
    };

    const updateShareAndQr = (inviteUrl) => {
        const hasValidUrl = !!inviteUrl;

        if (shareBtn) {
            shareBtn.disabled = !hasValidUrl;
        }

        if (qrWrapEl) {
            qrWrapEl.hidden = !hasValidUrl;
        }

        if (!hasValidUrl) return;
        const qr = ensureQrCode();
        if (!qr) return;

        try {
            qr.clear();
            qr.makeCode(inviteUrl.toString());
        } catch {
            // No-op: QR generation failure should not block the form.
        }
    };

    const updatePreview = () => {
        if (!previewEl) return;
        const inviteUrl = safe(roomEl?.value) ? buildInviteUrl() : null;
        previewEl.value = inviteUrl ? inviteUrl.toString() : `${window.location.origin}/join/...`;
        if (copyBtn) copyBtn.disabled = !inviteUrl;
        if (copyPersonalBtn) copyPersonalBtn.disabled = !inviteUrl;
        updateShareAndQr(inviteUrl);
    };

    const copyToClipboard = async (text) => {
        if (navigator.clipboard?.writeText && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return;
        }
        // Fallback
        const tmp = document.createElement('textarea');
        tmp.value = text;
        tmp.setAttribute('readonly', '');
        tmp.style.position = 'fixed';
        tmp.style.left = '-9999px';
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        document.body.removeChild(tmp);
    };

    if (!form) return;

    if (randomRoomBtn && roomEl) {
        randomRoomBtn.addEventListener('click', () => {
            setError('');
            setStatus('');
            roomEl.value = uuidv4();
            updatePreview();
            roomEl.focus();
        });
    }

    // Live preview
    updatePreview();

    durationEl?.addEventListener('change', () => syncDurationCustom(true));
    syncDurationCustom();
    [roomEl, noiseSuppressionEl].forEach((el) => {
        if (!el) return;
        el.addEventListener('input', updatePreview);
        el.addEventListener('change', updatePreview);
    });

    if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
            setError('');
            setStatus('');
            try {
                await copyToClipboard(buildInviteUrl().toString());
                setStatus(t('Link copied to clipboard.'));
            } catch (err) {
                setError(err?.message || t('Unable to copy join URL'));
            }
        });
    }

    if (copyPersonalBtn) {
        copyPersonalBtn.addEventListener('click', async () => {
            setError('');
            setStatus('');
            try {
                await copyToClipboard(buildJoinUrl().toString());
                setStatus(t('Personal link copied. Do not share it.'));
            } catch (err) {
                setError(err?.message || t('Unable to copy join URL'));
            }
        });
    }

    if (shareBtn && canWebShare) {
        shareBtn.addEventListener('click', async () => {
            setError('');
            setStatus('');
            try {
                await navigator.share({
                    title: document.title || 'MiroTalk Room',
                    url: buildInviteUrl().toString(),
                });
            } catch (err) {
                // Ignore user cancellation; surface other errors.
                const msg = err && err.name === 'AbortError' ? '' : err?.message;
                if (msg) setError(msg);
            }
        });
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        setError('');
        setStatus('');
        try {
            const joinUrl = buildJoinUrl();
            window.location.href = joinUrl.toString();
        } catch (err) {
            setError(err?.message || t('Unable to build join URL'));
        }
    });
});

// Header: transparent at the top, glass bar once the page is scrolled (matches the landing page).
document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('.cr-header');
    if (!header) return;
    let ticking = false;
    const update = () => {
        ticking = false;
        header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    window.addEventListener(
        'scroll',
        () => {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(update);
        },
        { passive: true }
    );
    update();
});
