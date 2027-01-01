'use strict';

const crypto = require('crypto');

/**
 * Constant-time comparison of two secrets (API keys, tokens, signatures, passwords).
 * Anything but two non-empty strings never matches, so an unset secret cannot authorize a request.
 * @param {*} provided
 * @param {*} expected
 * @returns {boolean}
 */
function safeCompareSecret(provided, expected) {
    if (typeof provided !== 'string' || typeof expected !== 'string' || !provided || !expected) return false;
    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = { safeCompareSecret };
