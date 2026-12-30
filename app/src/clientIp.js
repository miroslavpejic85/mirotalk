'use strict';

/**
 * Trusted reverse proxies in front of the server (TRUST_PROXY):
 * - false : X-Forwarded-For is ignored, the socket address is used
 * - 1, 2… : number of proxies that append to X-Forwarded-For. The address is counted from the right,
 *           so the entries a client puts in the header itself are never used
 * - true  : leftmost X-Forwarded-For entry. Safe only when the proxy overwrites the header
 */
function parseTrustProxy(value) {
    if (value === true || value === 'true') return true;
    const hops = Number(value);
    return Number.isInteger(hops) && hops > 0 ? hops : false;
}

function resolveTrustProxy(config, env = process.env) {
    const trustProxy = parseTrustProxy(config?.server?.trustProxy);
    // A config.js older than the hop count support only knows TRUST_PROXY=true
    const envHops = parseTrustProxy(env.TRUST_PROXY);
    return !trustProxy && typeof envHops === 'number' ? envHops : trustProxy;
}

/**
 * Client IP from X-Forwarded-For, or null when there is no trusted proxy or no header.
 */
function getForwardedIp(headers, trustProxy) {
    if (!trustProxy) return null;
    const entries = String(headers?.['x-forwarded-for'] || '')
        .split(',')
        .map((entry) => entry.trim());
    // Same rule as the Express "trust proxy" hop count: with fewer entries than proxies, the leftmost is used
    const index = trustProxy === true ? 0 : Math.max(entries.length - trustProxy, 0);
    return entries[index] || null;
}

module.exports = { parseTrustProxy, resolveTrustProxy, getForwardedIp };
