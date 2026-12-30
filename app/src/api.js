'use strict';

const jwt = require('jsonwebtoken');
const { encryptPayload } = require('./tokenPayload');

const { v4: uuidV4 } = require('uuid');

const config = require('./config');
const { getJwtKeys } = require('./jwtSecret');
const RoomBreakouts = require('./roomBreakouts');
const JWT_EXP = config.jwt.exp;
// Published in the templates over time, never accepted
const DEFAULT_API_KEY_SECRETS = ['mirotalkp2p_default_secret', 'mirotalk_default_secret'];
const KICK_REASON_MAX_LENGTH = 200;
const ROOM_META_KEYS = new Set(['lock', 'password', 'joinLock']);
// API action name => 'peerAction' notification the participant's app already handles
const PEER_ACTIONS = { mute: 'muteAudio', stopVideo: 'hideVideo', stopScreen: 'stopScreen' };

function getRoomPeers(peers, room) {
    if (!Object.hasOwn(peers, room)) return [];
    return Object.entries(peers[room]).filter(([key]) => !ROOM_META_KEYS.has(key));
}

function findPeerError(peers, room, peerId) {
    const roomPeers = getRoomPeers(peers, room);
    if (!roomPeers.length) return { success: false, status: 404, error: 'Room not found' };
    if (!roomPeers.some(([id]) => id === peerId)) {
        return { success: false, status: 404, error: 'Participant not found' };
    }
    return null;
}

module.exports = class ServerApi {
    constructor(host = null, authorization = null, api_key_secret = null) {
        this._host = host;
        this._authorization = authorization;
        this._api_key_secret = api_key_secret;
    }

    // False while API_KEY_SECRET is unset or still a published default: the REST API stays closed
    static isOwnSecret(secret) {
        return typeof secret === 'string' && secret !== '' && !DEFAULT_API_KEY_SECRETS.includes(secret);
    }

    isAuthorized() {
        if (!ServerApi.isOwnSecret(this._api_key_secret)) return false;
        if (!this._authorization || typeof this._authorization !== 'string') return false;
        if (this._authorization !== this._api_key_secret) return false;
        return true;
    }

    getUnauthorizedError() {
        return ServerApi.isOwnSecret(this._api_key_secret)
            ? 'Unauthorized!'
            : 'Set your own API_KEY_SECRET to use the REST API.';
    }

    // Plain-text reason shown to the participants (clients render it as text)
    static normalizeReason(message) {
        if (typeof message !== 'string') return '';
        return message
            .replace(/[\u0000-\u001F\u007F]+/g, ' ')
            .trim()
            .slice(0, KICK_REASON_MAX_LENGTH)
            .trim();
    }

    getStats(peers, timestamp = new Date().toISOString()) {
        let totalRooms = 0;
        let totalPeers = 0;

        for (const room_id in peers) {
            totalRooms++; // Increment room count
            totalPeers += Object.keys(peers[room_id]).filter((k) => !ROOM_META_KEYS.has(k)).length;
        }

        return {
            timestamp,
            totalRooms,
            totalPeers,
        };
    }

    getActiveRooms(roomList) {
        return Object.entries(roomList).map(([roomId, room]) => {
            // Breakout room display name given by the presenter
            const name = RoomBreakouts.isBreakoutRoom(roomId)
                ? RoomBreakouts.getRoom(RoomBreakouts.getByRoom(roomId), roomId)?.name
                : null;
            return {
                id: roomId,
                ...(name ? { name } : {}),
                peers:
                    room && typeof room === 'object'
                        ? Object.keys(room).filter((k) => !ROOM_META_KEYS.has(k)).length
                        : 0,
                // Same form as the client's getJoinRoomPath(), so # ? / % in the name survive
                join: this.getProtocol() + this._host + '/join/' + this.encodeRoomPath(roomId),
            };
        });
    }

    encodeRoomPath(roomId) {
        try {
            return encodeURIComponent(roomId);
        } catch (err) {
            // A lone surrogate can't be URL-encoded, so no link can point to this room.
            // Encode the well-formed name instead of failing the whole list.
            return encodeURIComponent(roomId.toWellFormed());
        }
    }

    getMeetings(peers) {
        const meetings = {};
        for (const room_id in peers) {
            // The password of a locked room is never exposed
            const { password, ...meeting } = peers[room_id];
            meetings[room_id] = meeting;
        }
        return meetings;
    }

    getMeeting(peers, room) {
        const roomPeers = getRoomPeers(peers, room);
        if (!roomPeers.length) return { success: false, status: 404, error: 'Room not found' };
        return {
            success: true,
            meeting: {
                roomId: room,
                peers: roomPeers.map(([id, peer]) => ({
                    id,
                    name: peer.peer_name,
                    presenter: Boolean(peer.peer_presenter),
                    video: Boolean(peer.peer_video_status),
                    audio: Boolean(peer.peer_audio_status),
                    screen: Boolean(peer.peer_screen_status),
                    hand: Boolean(peer.peer_hand_status),
                    os: peer.os || '',
                    browser: peer.browser || '',
                })),
            },
        };
    }

    // rooms: the room plus its breakout rooms
    endMeeting(peers, room, message, { rooms = [room], kickPeer }) {
        const targets = rooms.flatMap((roomId) => getRoomPeers(peers, roomId).map(([id]) => [roomId, id]));
        if (!targets.length) return { success: false, status: 404, error: 'Room not found' };
        const reason = ServerApi.normalizeReason(message);
        for (const [roomId, id] of targets) kickPeer(roomId, id, reason);
        return { success: true, message: 'Meeting ended', room };
    }

    removePeer(peers, room, peerId, message, { kickPeer }) {
        const error = findPeerError(peers, room, peerId);
        if (error) return error;
        kickPeer(room, peerId, ServerApi.normalizeReason(message));
        return { success: true, message: 'Participant removed', room, peerId };
    }

    // Like the same action from a presenter: the participant's app applies it and can undo it
    peerAction(peers, room, peerId, action, { sendAction }) {
        if (!Object.hasOwn(PEER_ACTIONS, action)) {
            const actions = Object.keys(PEER_ACTIONS).join(', ');
            return { success: false, status: 400, error: `Invalid action, use one of: ${actions}` };
        }
        const error = findPeerError(peers, room, peerId);
        if (error) return error;
        sendAction(peerId, PEER_ACTIONS[action]);
        return { success: true, message: 'Action sent', room, peerId, action };
    }

    getMeetingURL() {
        return this.getProtocol() + this._host + '/join/' + uuidV4();
    }

    getJoinURL(data) {
        // Get data
        const { room, name, avatar, audio, video, screen, chat, notify, hide, duration, token } = data;
        const { noiseSuppression } = data;

        const roomValue = room || uuidV4();
        const nameValue = name || 'User-' + this.getRandomNumber();
        const avatarValue = avatar || false;
        const audioValue = audio || false;
        const videoValue = video || false;
        const screenValue = screen || false;
        const chatValue = chat || false;
        const hideValue = hide || false;
        const notifyValue = notify || false;
        const durationValue = duration || 'unlimited';
        // Optional: omitted means the server default applies
        const noiseSuppressionParam =
            noiseSuppression === undefined || noiseSuppression === null || noiseSuppression === ''
                ? ''
                : `&noiseSuppression=${encodeURIComponent(noiseSuppression)}`;
        const jwtToken = token ? '&token=' + this.getToken(token) : '';

        const joinURL =
            this.getProtocol() +
            this._host +
            '/join?' +
            `room=${encodeURIComponent(roomValue)}` +
            `&name=${encodeURIComponent(nameValue)}` +
            `&avatar=${encodeURIComponent(avatarValue)}` +
            `&audio=${audioValue}` +
            `&video=${videoValue}` +
            `&screen=${screenValue}` +
            `&chat=${chatValue}` +
            `&hide=${hideValue}` +
            `&notify=${notifyValue}` +
            `&duration=${durationValue}` +
            noiseSuppressionParam +
            jwtToken;

        return joinURL;
    }

    getToken(token) {
        if (!token) return '';

        const { username = 'username', password = 'password', presenter = false, expire, permissions } = token;

        const expireValue = expire || JWT_EXP;
        const jwtKeys = getJwtKeys(config.jwt.key);

        // Constructing payload
        const payload = {
            username: String(username),
            password: String(password),
            presenter: String(presenter),
            ...(permissions !== undefined && { permissions }),
        };

        // Encrypt payload (AES-256-GCM)
        const payloadString = JSON.stringify(payload);
        const encryptedPayload = encryptPayload(payloadString, jwtKeys.encrypt);

        // Constructing JWT token
        const jwtToken = jwt.sign({ data: encryptedPayload }, jwtKeys.sign, { expiresIn: expireValue });

        return jwtToken;
    }

    getProtocol() {
        return 'http' + (this._host.includes('localhost') ? '' : 's') + '://';
    }

    getRandomNumber() {
        return Math.floor(Math.random() * 999999);
    }
};
