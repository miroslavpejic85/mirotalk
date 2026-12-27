'use strict';

const crypto = require('crypto');

// How long a member that lost its connection can come back without being asked again for the room access
const RETURN_WINDOW_MS = 2 * 60 * 1000;

const SESSION_KEY_PATTERN = /^[\w-]{32,128}$/;

// The signaling connection dropped, the peer itself did not leave: its peer connections can still be alive
const CONNECTION_LOST_REASONS = new Set([
    'transport close',
    'transport error',
    'ping timeout',
    'server shutting down', // io.close()
]);

const lostMembers = new Map(); // room_id -> Map(peer_id -> expiration time)

/**
 * Stable peer id across reconnections and server restarts. It is derived from a secret known only by the page,
 * so the other peers, who know the id, can't take it over.
 * @param {object} auth Socket.IO handshake auth
 * @returns {string|null} same format as a Socket.IO id, null without a valid key
 */
function getPeerId(auth) {
    const key = auth?.sessionKey;
    if (typeof key !== 'string' || !SESSION_KEY_PATTERN.test(key)) return null;
    return crypto.createHash('sha256').update(`mirotalk-peer:${key}`).digest('base64url').slice(0, 20);
}

/**
 * @param {object} socket
 * @param {string} reason Socket.IO disconnect reason
 * @returns {boolean} false if the peer left on purpose or was removed
 */
function isConnectionLost(socket, reason) {
    if (socket.forcedExit) return false;
    return socket.replaced === true || CONNECTION_LOST_REASONS.has(reason);
}

function rememberLostMember(room_id, peer_id, now = Date.now()) {
    if (!lostMembers.has(room_id)) lostMembers.set(room_id, new Map());
    const members = lostMembers.get(room_id);
    for (const [id, expiresAt] of members) {
        if (expiresAt <= now) members.delete(id);
    }
    members.set(peer_id, now + RETURN_WINDOW_MS);
}

function forgetMember(room_id, peer_id) {
    lostMembers.get(room_id)?.delete(peer_id);
}

function isReturningMember(room_id, peer_id, now = Date.now()) {
    return (lostMembers.get(room_id)?.get(peer_id) || 0) > now;
}

function clear(room_id) {
    lostMembers.delete(room_id);
}

module.exports = {
    RETURN_WINDOW_MS,
    getPeerId,
    isConnectionLost,
    rememberLostMember,
    forgetMember,
    isReturningMember,
    clear,
};
