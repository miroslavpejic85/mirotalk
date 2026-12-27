'use strict';

const jwt = require('jsonwebtoken');
const { encryptPayload } = require('./tokenPayload');

const { v4: uuidV4 } = require('uuid');

const config = require('./config');
const { getJwtKeys } = require('./jwtSecret');
const RoomBreakouts = require('./roomBreakouts');
const JWT_EXP = config.jwt.exp;
module.exports = class ServerApi {
    constructor(host = null, authorization = null, api_key_secret = null) {
        this._host = host;
        this._authorization = authorization;
        this._api_key_secret = api_key_secret;
    }

    isAuthorized() {
        if (!this._api_key_secret || typeof this._api_key_secret !== 'string') return false;
        if (!this._authorization || typeof this._authorization !== 'string') return false;
        if (this._authorization !== this._api_key_secret) return false;
        return true;
    }

    getStats(peers, timestamp = new Date().toISOString()) {
        const metaKeys = new Set(['lock', 'password', 'joinLock']);
        let totalRooms = 0;
        let totalPeers = 0;

        for (const room_id in peers) {
            totalRooms++; // Increment room count
            totalPeers += Object.keys(peers[room_id]).filter((k) => !metaKeys.has(k)).length;
        }

        return {
            timestamp,
            totalRooms,
            totalPeers,
        };
    }

    getActiveRooms(roomList) {
        const metaKeys = new Set(['lock', 'password', 'joinLock']);
        return Object.entries(roomList).map(([roomId, room]) => {
            // Breakout room display name given by the presenter
            const name = RoomBreakouts.isBreakoutRoom(roomId)
                ? RoomBreakouts.getRoom(RoomBreakouts.getByRoom(roomId), roomId)?.name
                : null;
            return {
                id: roomId,
                ...(name ? { name } : {}),
                peers: room && typeof room === 'object' ? Object.keys(room).filter((k) => !metaKeys.has(k)).length : 0,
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
            const meeting = peers[room_id];
            meetings[room_id] = meeting;
        }
        return meetings;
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
