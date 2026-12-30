'use strict';

const MIN_SECRET_LENGTH = 32;

// Values that were published in the source/templates: the session cookie is encrypted with this secret,
// so anyone knowing it can forge the session of any user.
const KNOWN_DEFAULT_SECRETS = ['mirotalk-p2p-oidc-secret'];

// `secret` can be a list (key rotation): every entry is accepted for decryption, so all of them must be safe.
function toList(secret) {
    return Array.isArray(secret) ? secret : [secret];
}

// Returns the problem that must prevent the startup, or null
function getOidcSecretProblem(secret) {
    const secrets = toList(secret);
    if (!secrets.length || secrets.some((entry) => !entry || !String(entry).trim())) return 'SESSION_SECRET is not set';
    if (secrets.some((entry) => KNOWN_DEFAULT_SECRETS.includes(String(entry).trim()))) {
        return 'SESSION_SECRET is set to a publicly known default value';
    }
    return null;
}

function isOidcSecretShort(secret) {
    return toList(secret).some((entry) => String(entry || '').length < MIN_SECRET_LENGTH);
}

module.exports = { getOidcSecretProblem, isOidcSecretShort, MIN_SECRET_LENGTH };
