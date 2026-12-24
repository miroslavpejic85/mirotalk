'use strict';

/**
 * Follow me (server-authoritative): one presenter per room leads, everyone who is not a presenter sees
 * the video or the screen the leader pinned or focused.
 * The leader is always a joined presenter: the server stops it when that peer leaves or loses the role.
 */

const TYPES = ['pin', 'focus'];
const KINDS = ['video', 'screen'];

const rooms = new Map(); // room_id -> { leader_id, leader_name, target }

/**
 * @param {string} roomId
 * @returns {{ leader_id: string|null, leader_name: string, target: object|null }}
 */
function get(roomId) {
    const { leader_id = null, leader_name = '', target = null } = rooms.get(roomId) || {};
    return { leader_id, leader_name, target };
}

/**
 * @param {object} target { type, kind, peer_id } sent by the leader
 * @param {function} isMember (peer_id) => boolean, joined to the room
 * @returns {object|null} valid target, null when nothing is pinned or focused
 */
function parseTarget(target, isMember) {
    if (!target || typeof target !== 'object') return null;
    const { type, kind, peer_id } = target;
    if (!TYPES.includes(type) || !KINDS.includes(kind) || typeof peer_id !== 'string' || !isMember(peer_id))
        return null;
    return { type, kind, peer_id };
}

/** Lead the room, replacing the previous leader */
function start(roomId, leader_id, leader_name, target) {
    rooms.set(roomId, { leader_id, leader_name, target });
}

function isLeader(roomId, peerId) {
    return !!peerId && rooms.get(roomId)?.leader_id === peerId;
}

/** @returns {boolean} false if the peer is not the leader */
function setTarget(roomId, peerId, target) {
    if (!isLeader(roomId, peerId)) return false;
    rooms.get(roomId).target = target;
    return true;
}

/** @returns {boolean} false if the peer is not the leader */
function stop(roomId, peerId) {
    return isLeader(roomId, peerId) && rooms.delete(roomId);
}

module.exports = { get, parseTarget, start, setTarget, stop };
