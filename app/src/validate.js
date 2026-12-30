'use strict';

const path = require('path');

const checkXSS = require('./xss.js');

const MAX_PASSWORD_LENGTH = 36;

function isValidPassword(input) {
    return typeof input === 'string' && input.length > 0 && input.length <= MAX_PASSWORD_LENGTH;
}

function isValidRoomName(input) {
    if (!input || typeof input !== 'string') {
        return false;
    }
    // Room names are used as object keys: these would reach the object prototype
    if (['__proto__', 'constructor', 'prototype'].includes(input.trim())) {
        return false;
    }
    const room = checkXSS(input);
    return !room ? false : !hasPathTraversal(room);
}

function hasPathTraversal(input) {
    if (!input || typeof input !== 'string') {
        return false;
    }

    let decodedInput = input;
    try {
        decodedInput = decodeURIComponent(input);
        decodedInput = decodeURIComponent(decodedInput);
    } catch (err) {}

    const pathTraversalPattern = /(\.\.(\/|\\))+/;
    const excessiveDotsPattern = /(\.{4,}\/+|\.{4,}\\+)/;
    const complexTraversalPattern = /(\.{2,}(\/+|\\+))/;

    if (complexTraversalPattern.test(decodedInput)) {
        return true;
    }

    const normalizedPath = path.normalize(decodedInput);

    if (pathTraversalPattern.test(normalizedPath) || excessiveDotsPattern.test(normalizedPath)) {
        return true;
    }

    return false;
}

function isValidData(data) {
    if (!data || typeof data !== 'object') {
        return false;
    }
    return Object.keys(data).length > 0;
}

/**
 * Block private / loopback / link-local / unspecified hosts.
 * Note: does NOT do DNS resolution, so a public domain that resolves to
 * an internal IP (DNS rebinding) is not caught here — defending against
 * that on a signaling broadcast is out of scope.
 * @param {string} host  lowercased hostname (no brackets for IPv6)
 * @returns {boolean}
 */
function isPrivateOrLoopbackHost(host) {
    // IPv4
    const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (m) {
        const o = m.slice(1).map(Number);
        if (o.some((n) => n > 255)) return true; // malformed → treat as unsafe
        if (o[0] === 0) return true; // 0.0.0.0/8
        if (o[0] === 10) return true; // 10/8
        if (o[0] === 127) return true; // loopback
        if (o[0] === 169 && o[1] === 254) return true; // link-local
        if (o[0] === 172 && o[1] >= 16 && o[1] <= 31) return true; // 172.16/12
        if (o[0] === 192 && o[1] === 168) return true; // 192.168/16
        if (o[0] === 100 && o[1] >= 64 && o[1] <= 127) return true; // CGNAT
        if (o[0] >= 224) return true; // multicast / reserved
        return false;
    }
    // IPv6 (rough — block the well-known unsafe ranges)
    if (host.includes(':')) {
        if (host === '::' || host === '::1') return true;
        if (host.startsWith('fe80:') || host.startsWith('fe80::')) return true; // link-local
        if (/^f[cd][0-9a-f]{2}:/.test(host)) return true; // ULA fc00::/7
        if (host.startsWith('ff')) return true; // multicast
        // IPv4-mapped: ::ffff:127.0.0.1
        const v4 = host.match(/:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
        if (v4) return isPrivateOrLoopbackHost(v4[1]);
        // IPv4-mapped hex: ::ffff:7f00:1
        const hexV4 = host.match(/(?:^|:)ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
        if (hexV4) {
            const high = parseInt(hexV4[1], 16);
            const low = parseInt(hexV4[2], 16);
            return isPrivateOrLoopbackHost(`${high >> 8}.${high & 0xff}.${low >> 8}.${low & 0xff}`);
        }
        return false;
    }
    return false;
}

/**
 * Decide whether a fabric image `src` is safe to broadcast.
 *  - accepts `data:image/<mime>;...`
 *  - accepts `http(s)://` to a public host (rejects loopback / private /
 *    link-local IPs and `localhost`)
 *  - rejects everything else
 * @param {string} src
 * @returns {boolean}
 */
function isSafeImageSrc(src) {
    if (typeof src !== 'string') return false;
    const trimmed = src.trim();
    if (!trimmed) return false;

    if (/^data:image\/[a-z0-9.+-]+[;,]/i.test(trimmed)) return true;

    let url;
    try {
        url = new URL(trimmed);
    } catch (e) {
        return false;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;

    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (!host) return false;
    if (host === 'localhost' || host.endsWith('.localhost')) return false;
    if (isPrivateOrLoopbackHost(host)) return false;
    return true;
}

const ROOM_GIF_URL_MAX_LENGTH = 2048;

/**
 * Validate a Room Reactions GIF URL before it is relayed to the room.
 * Only bounded https URLs without whitespace, quotes or angle brackets are accepted.
 * @param {string} url
 * @returns {boolean}
 */
function isValidRoomGifUrl(url) {
    if (typeof url !== 'string' || !url || url.length > ROOM_GIF_URL_MAX_LENGTH) return false;
    if (/[\s"'<>`]/.test(url)) return false;
    try {
        return new URL(url).protocol === 'https:';
    } catch {
        return false;
    }
}

/**
 * Peer names are shown to every room member, sometimes as HTML (toasts, dialogs): keep plain text only.
 * checkXSS already strips scripts/handlers but keeps tags like <a href> / <img src> (phishing, tracking).
 * Idempotent, so a name sent back by the client normalizes to the stored one.
 * @param {string} name
 * @returns {string} name without any HTML tag or angle bracket
 */
function sanitizePeerName(name) {
    if (typeof name !== 'string') return '';
    // checkXSS decodes one entity level per pass: repeat until stable (bounded) so nested encodings are stripped too
    let clean = name;
    for (let i = 0; i < 5; i++) {
        const sanitized = checkXSS(clean);
        if (typeof sanitized !== 'string') return '';
        const next = sanitized
            .replace(/<[^>]*>/g, '')
            .replace(/[<>]/g, '')
            .trim();
        if (next === clean) break;
        clean = next;
    }
    return clean;
}

/**
 * Avatar URLs are rendered by every room member: keep only normalized http(s) URLs. The WHATWG
 * serializer percent-encodes quotes and angle brackets, so the value can't break out of an attribute.
 * @param {string} url
 * @returns {string|false} normalized URL or false if not a valid http(s) URL
 */
function sanitizeAvatarURL(url) {
    if (!url || typeof url !== 'string') return false;
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : false;
    } catch {
        return false;
    }
}

/**
 * Find a URL that fabric.js would load from a whiteboard object, at any depth (groups, clip paths, patterns...).
 * It also loads a `sourcePath`, and the `objects` of a group when they are a string: never sent by our clients.
 * @param {object} value
 * @returns {string|null} the first one that is not safe
 */
function findUnsafeSource(value) {
    if (!value || typeof value !== 'object') return null;
    for (const [key, item] of Object.entries(value)) {
        if (typeof item === 'string') {
            if (['sourcePath', 'objects'].includes(key)) return item;
            if (['src', 'source'].includes(key) && !isSafeImageSrc(item)) return item;
        } else {
            const src = findUnsafeSource(item);
            if (src !== null) return src;
        }
    }
    return null;
}

/**
 * Sanitize a fabric.js canvas JSON payload broadcast via `wbCanvasToJson`.
 *
 * The whiteboard accepts `image` objects whose `src` is loaded by every
 * recipient's browser. An attacker could otherwise embed URLs like
 * `http://internal-host/...` or `https://attacker.com/log?victim=...` to
 * turn every peer into a tracking beacon / internal-network probe.
 *
 * Mutates `config` in place:
 *   - if `wbCanvasJson` is a string (legitimate clients send it stringified),
 *     parse → filter → re-stringify
 *   - if it's already an object, filter in place
 * Allowed image `src` schemes:
 *   - `data:image/...`               (uploaded files via FileReader)
 *   - `http(s)://<public-host>/...`  (image-from-URL feature)
 * Blocked: javascript:, file:, vbscript:, blob:, gopher:, etc. and any
 * http(s):// URL whose host is a loopback / private / link-local IP or
 * the literal `localhost`, also when nested in other objects or used as the
 * canvas background. Objects without URLs (text, paths, ...) are untouched.
 *
 * @param {object} config
 * @param {(msg: string, ctx?: object) => void} [onDrop]  optional callback when an image is dropped
 */
function sanitizeWbCanvasJson(config, onDrop) {
    if (!config || typeof config !== 'object') return;

    const raw = config.wbCanvasJson;
    if (!raw) return;

    let parsed = raw;
    let wasString = false;
    if (typeof raw === 'string') {
        wasString = true;
        try {
            parsed = JSON.parse(raw);
        } catch (e) {
            // Not parseable JSON, leave untouched (validator would normally reject).
            return;
        }
    }

    if (!parsed || typeof parsed !== 'object') return;

    for (const [key, value] of Object.entries(parsed)) {
        if (Array.isArray(value) || findUnsafeSource({ [key]: value }) === null) continue;
        delete parsed[key];
        if (typeof onDrop === 'function') onDrop('wbCanvasToJson: dropped canvas property with unsafe src', { key });
    }

    if (!Array.isArray(parsed.objects)) {
        if (wasString) config.wbCanvasJson = JSON.stringify(parsed);
        return;
    }

    parsed.objects = parsed.objects.filter((obj) => {
        if (!obj || typeof obj !== 'object') return true;
        const isImage = String(obj.type || '').toLowerCase() === 'image';
        const src = isImage && !isSafeImageSrc(obj.src) ? obj.src : findUnsafeSource(obj);
        if (src === null) return true;
        if (typeof onDrop === 'function') {
            onDrop('wbCanvasToJson: dropped object with unsafe src', { src });
        }
        return false;
    });

    if (wasString) config.wbCanvasJson = JSON.stringify(parsed);
}

module.exports = {
    isValidPassword,
    isValidRoomName,
    hasPathTraversal,
    isValidData,
    isSafeImageSrc,
    isValidRoomGifUrl,
    sanitizeAvatarURL,
    sanitizePeerName,
    isPrivateOrLoopbackHost,
    sanitizeWbCanvasJson,
};
