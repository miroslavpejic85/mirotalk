'use strict';

const MODES = ['precise', 'country'];

/**
 * What a participant shares when a presenter asks for the location:
 * - precise: exact position from the browser (default)
 * - country: country only, resolved by the server from the participant IP
 * Falls back to the env variable for the config files created before this option.
 */
function resolveGeoLocationMode(mode = process.env.GEO_LOCATION_MODE) {
    const value = String(mode ?? '')
        .trim()
        .toLowerCase();
    return MODES.includes(value) ? value : 'precise';
}

/**
 * Keep only the country of an IP lookup response, whatever the provider.
 * - geojs: { country_code: 'ES', country: 'Spain' }
 * - ip2location: { country_code: 'ES', country_name: 'Spain' }
 * - internetdata: { location: { country: 'ES', country_name: 'Spain' } }
 * @returns {{ country_code: string, country_name: string }|null}
 */
function getCountry(data) {
    const location = data?.location && typeof data.location === 'object' ? data.location : data;
    const country_code = String(location?.country_code || location?.country || '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(country_code)) return null;

    const country_name = String(location.country_name || location.country || country_code).slice(0, 100);
    return { country_code, country_name };
}

/**
 * Location requests waiting for an answer, so a country is looked up and sent only to who asked for it.
 */
class GeoLocationRequests {
    constructor() {
        this.requests = new Map();
    }

    key(room_id, from, to) {
        return JSON.stringify([room_id, from, to]);
    }

    add(room_id, from, to) {
        const key = this.key(room_id, from, to);
        const count = (this.requests.get(key)?.count || 0) + 1;
        this.requests.set(key, { from, to, count });
    }

    // Counted: asking twice closes the first popup, which answers "declined" before the second one is accepted
    take(room_id, from, to) {
        const key = this.key(room_id, from, to);
        const request = this.requests.get(key);
        if (!request) return false;
        if (--request.count === 0) this.requests.delete(key);
        return true;
    }

    removePeer(peer_id) {
        for (const [key, { from, to }] of this.requests) {
            if (from === peer_id || to === peer_id) this.requests.delete(key);
        }
    }
}

module.exports = { resolveGeoLocationMode, getCountry, GeoLocationRequests };
