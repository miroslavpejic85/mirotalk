'use strict';

const RoomBreakouts = require('./roomBreakouts');
const { FeaturePolicy } = require('./featurePolicy');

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
    'chat_cant_use',
    'chat_cant_publicly',
    'chat_cant_privately',
    'chat_cant_save',
    'files_cant_share',
    'media_cant_sharing',
    'polls_cant_use',
    'polls_cant_create',
    'whiteboard_cant_use',
    'whiteboard_cant_save',
    'editor_cant_use',
    'editor_cant_save',
    'snapshot_cant_take',
    'recording_cant_start',
    'reactions_cant_send',
    'hand_cant_raise',
    'transcription_cant_use',
];

const rooms = new Map(); // room_id -> { active: Set(rules), isStarted } isStarted: the starting rules can't be applied anymore
let policy = new FeaturePolicy({}, {});

/**
 * @param {FeaturePolicy} featurePolicy rules locked by the server owner
 */
function setPolicy(featurePolicy) {
    policy = featurePolicy;
}

function isRule(rule) {
    return RULES.includes(rule);
}

// Breakout rooms follow the main room, but people must be able to talk to each other there
function isInherited(rule) {
    return !rule.startsWith('audio_') && !rule.startsWith('video_');
}

function getOwnerRoom(roomId, rule) {
    return (isInherited(rule) && RoomBreakouts.getByRoom(roomId)?.mainRoom) || roomId;
}

function getState(roomId) {
    let state = rooms.get(roomId);
    if (!state) rooms.set(roomId, (state = { active: new Set(), isStarted: false }));
    return state;
}

function setRule(roomId, rule, status) {
    const state = getState(getOwnerRoom(roomId, rule));
    if (status) state.active.add(rule);
    else state.active.delete(rule);
    state.isStarted = true;
}

function isActive(roomId, rule) {
    if (policy.isLocked(rule)) return policy.rules[rule] !== 'on';
    return !!rooms.get(getOwnerRoom(roomId, rule))?.active.has(rule);
}

/**
 * @param {string} rule
 * @returns {boolean} the server owner turned it off for everyone, presenters included
 */
function isOff(rule) {
    return policy.isOff(rule);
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
 * @returns {boolean} false if the rule or the status are not valid, or the server owner locked the rule
 */
function set(roomId, rule, status) {
    if (!isRule(rule) || typeof status !== 'boolean' || policy.isLocked(rule)) return false;
    setRule(roomId, rule, status);
    return true;
}

/**
 * Many rules at once (presets), the ones locked by the server owner are left as they are
 * @param {string} roomId
 * @param {object} rules { rule: boolean }
 * @returns {boolean} false if a rule or a status is not valid: nothing is applied
 */
function setAll(roomId, rules) {
    const entries = rules && typeof rules === 'object' && !Array.isArray(rules) ? Object.entries(rules) : [];
    if (!entries.length || !entries.every(([rule, status]) => isRule(rule) && typeof status === 'boolean')) {
        return false;
    }
    for (const [rule, status] of entries) {
        if (!policy.isLocked(rule)) setRule(roomId, rule, status);
    }
    getState(roomId).isStarted = true;
    return true;
}

/**
 * Rules the room starts with: only once, and never over the choices of the presenters
 * @param {string} roomId
 * @param {object} rules { rule: boolean }
 * @returns {boolean} applied
 */
function start(roomId, rules) {
    return !rooms.get(roomId)?.isStarted && setAll(roomId, rules);
}

/**
 * A breakout session is closing: its rooms keep the rules of the main room until their last peer leaves
 */
function copy(fromRoomId, toRoomId) {
    const state = getState(toRoomId);
    const { active } = state;
    state.isStarted = true;
    for (const rule of RULES.filter(isInherited)) {
        if (rooms.get(fromRoomId)?.active.has(rule)) active.add(rule);
        else active.delete(rule);
    }
}

function clear(roomId) {
    rooms.delete(roomId);
}

module.exports = { RULES, setPolicy, isInherited, isActive, isOff, get, set, setAll, start, copy, clear };
