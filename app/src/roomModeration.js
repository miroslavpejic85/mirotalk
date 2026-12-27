'use strict';

/**
 * Room moderation rules (server-authoritative), set by the presenters and applied to everyone else.
 * The state lives outside peers[room] so it never reaches the clients with the peers list.
 */

const RULES = [
    // How the participants join
    'audio_start_muted',
    'video_start_hidden',
    // What the participants can't do
    'audio_cant_unmute',
    'video_cant_unhide',
    'screen_cant_share',
    'chat_cant_publicly',
    'chat_cant_privately',
    'chat_cant_save',
    'files_cant_share',
    'media_cant_sharing',
    'polls_cant_create',
    'editor_cant_save',
    'whiteboard_cant_save',
];

const rooms = new Map(); // room_id -> Set(active rules)

function isActive(roomId, rule) {
    return !!rooms.get(roomId)?.has(rule);
}

/**
 * @param {string} roomId
 * @returns {object} { rule: boolean } for every rule
 */
function get(roomId) {
    return Object.fromEntries(RULES.map((rule) => [rule, isActive(roomId, rule)]));
}

/**
 * @param {string} roomId
 * @param {string} rule
 * @param {boolean} status
 * @returns {boolean} false if the rule or the status are not valid
 */
function set(roomId, rule, status) {
    if (!RULES.includes(rule) || typeof status !== 'boolean') return false;
    const active = rooms.get(roomId) || new Set();
    if (status) active.add(rule);
    else active.delete(rule);
    if (active.size > 0) rooms.set(roomId, active);
    else rooms.delete(roomId);
    return true;
}

function clear(roomId) {
    rooms.delete(roomId);
}

module.exports = { RULES, isActive, get, set, clear };
