'use strict';

/**
 * Rules of the messages the peers exchange with PeerTransport: what can skip the signaling server, and what to accept
 * from a peer that skipped it.
 *
 * The signaling server checks what it relays (sender, role, moderation, content). These are the same checks done by who
 * receives a direct message, so a modified client gains nothing from the DataChannel: keep them aligned with server.js.
 */
class PeerMessages {
    static MAX_CANVAS_LENGTH = 2_000_000;
    static MAX_COORDINATE = 100_000;

    /** Whiteboard actions without a state on the server, the others (e.g. lock) need it for who joins later */
    static DIRECT_WHITEBOARD_ACTIONS = ['bgcolor', 'undo', 'redo', 'clear', 'open', 'close'];

    /**
     * @param {object} options
     * @param {function} options.getPeer (peer_id) => { peer_name, peer_avatar, peer_presenter } told by the server
     * @param {function} options.isPeerBlocked (rule, peer_id) => boolean, moderation rules
     * @param {function} options.isWhiteboardLocked () => boolean
     * @param {function} options.arePointersShown () => boolean, whiteboard participant names
     * @param {function} options.canDrawOnScreen (screenOwnerId, peer_id) => boolean
     * @param {function} options.isGifEnabled () => boolean
     */
    constructor(options) {
        Object.assign(this, options);
    }

    /**
     * @returns {boolean} only the last message matters, no need to deliver them all
     */
    isVolatile(type, payload) {
        return type === 'whiteboardPointer' || (type === 'videoDrawing' && payload?.type === 'laser');
    }

    /**
     * @param {string} type
     * @param {object} payload
     * @returns {object|null} what to send directly, null when it must pass through the server
     */
    toDirect(type, payload) {
        if (!this._isDirect(type, payload)) return null;
        // Proves who I am to the server: the other peers must never see it
        const { peer_uuid, ...directPayload } = payload;
        return directPayload;
    }

    _isDirect(type, payload) {
        switch (type) {
            case 'whiteboardAction':
                return PeerMessages.DIRECT_WHITEBOARD_ACTIONS.includes(payload.action);
            case 'whiteboardObject':
                return !PeerMessages.hasRemoteSource(payload.object);
            case 'wbCanvasToJson':
                return PeerMessages.isLocalCanvas(payload.wbCanvasJson);
            case 'videoPlayer':
                return payload.video_action !== 'open'; // the server checks the URL
            default:
                return true;
        }
    }

    /**
     * URLs loaded by everyone are checked by the server (e.g. not of a private network).
     * fabric.js also loads a sourcePath, and the objects of a group when they are a string.
     * @param {object} value whiteboard object or canvas
     * @returns {boolean}
     */
    static hasRemoteSource(value) {
        if (!value || typeof value !== 'object') return false;
        return Object.entries(value).some(([key, item]) => {
            if (typeof item !== 'string') return PeerMessages.hasRemoteSource(item);
            if (['sourcePath', 'objects'].includes(key)) return true;
            return ['src', 'source'].includes(key) && !/^data:image\/[a-z0-9.+-]+[;,]/i.test(item);
        });
    }

    static isLocalCanvas(json) {
        if (typeof json !== 'string' || json.length > PeerMessages.MAX_CANVAS_LENGTH) return false;
        try {
            const canvas = JSON.parse(json);
            return !!canvas && typeof canvas === 'object' && !PeerMessages.hasRemoteSource(canvas);
        } catch {
            return false;
        }
    }

    /**
     * Check a message received directly
     * @param {string} type
     * @param {object} payload
     * @param {string} peerId owner of the DataChannel
     * @returns {object|null} payload with the real identity of the sender and only the known fields, null if not allowed
     */
    accept(type, payload, peerId) {
        const peer = this.getPeer(peerId);
        if (!peer || !payload || typeof payload !== 'object') return null;
        try {
            if (!this._isDirect(type, payload)) return null;
            switch (type) {
                case 'message':
                    return this._acceptReaction(payload, peerId, peer);
                case 'caption':
                    return this._acceptCaption(payload, peerId, peer);
                case 'videoPlayer':
                    return this._acceptVideoPlayer(payload, peerId, peer);
                case 'whiteboardObject':
                case 'wbCanvasToJson':
                case 'whiteboardPointer':
                case 'whiteboardAction':
                    return this._acceptWhiteboard(type, payload, peerId, peer);
                case 'videoDrawing':
                    return this._acceptDrawing(payload, peerId);
                case 'fileInfo':
                    return this._acceptFileInfo(payload, peerId, peer);
                case 'fileAbort':
                case 'fileReceiveAbort':
                    return { peer_name: peer.peer_name };
                default:
                    return null;
            }
        } catch (err) {
            console.warn('[PeerMessages] not valid', type, err);
            return null;
        }
    }

    _acceptReaction({ type, emoji, shortcodes, gif }, peerId, { peer_name }) {
        if (this.isPeerBlocked('reactions_cant_send', peerId)) return null;
        if (type === 'roomGif') return this.isGifEnabled() ? { type, gif, peer_id: peerId, peer_name } : null;
        if (type !== 'roomEmoji' || typeof emoji !== 'string' || emoji.length > 64) return null;
        return { type, emoji, shortcodes: String(shortcodes ?? '').slice(0, 64), peer_name };
    }

    _acceptCaption({ action, data }, peerId, { peer_name }) {
        if (!['start', 'stop'].includes(action) || this.isPeerBlocked('transcription_cant_use', peerId)) return null;
        return {
            peer_name,
            action,
            data: {
                recognitionLanguageIndex: Number(data?.recognitionLanguageIndex) || 0,
                recognitionDialectIndex: Number(data?.recognitionDialectIndex) || 0,
            },
        };
    }

    _acceptVideoPlayer({ video_action, paused, time, broadcast }, peer_id, { peer_name }) {
        const config = { peer_id, peer_name, video_action, broadcast: !!broadcast };
        if (video_action === 'close') return config;
        if (video_action !== 'sync' || typeof paused !== 'boolean') return null;
        return Number.isFinite(time) && time >= 0 && time <= 86400 ? { ...config, paused, time } : null;
    }

    _acceptWhiteboard(type, payload, peerId, { peer_name, peer_presenter }) {
        if (this.isPeerBlocked('whiteboard_cant_use', peerId)) return null;
        if (type === 'whiteboardAction') {
            const { action, color } = payload;
            if (!peer_presenter) return null;
            if (action === 'bgcolor' && !/^[#\w(),.%\s-]{1,64}$/.test(color)) return null;
            return { peer_name, action, color };
        }

        if (this.isWhiteboardLocked() && !peer_presenter) return null;
        if (type === 'wbCanvasToJson') return { peer_name, wbCanvasJson: payload.wbCanvasJson };

        if (type === 'whiteboardPointer') {
            const { x, y, active } = payload;
            const isValid = [x, y].every((n) => Number.isFinite(n) && Math.abs(n) <= PeerMessages.MAX_COORDINATE);
            return this.arePointersShown() && isValid ? { peer_id: peerId, peer_name, x, y, active: !!active } : null;
        }

        const { action, object_id, object } = payload;
        if (typeof object_id !== 'string' || object_id.length > 200) return null;
        if (action === 'remove') return { action, object_id };
        if (action !== 'upsert' || !object || typeof object !== 'object') return null;
        const wbAuthor = String(peer_name || 'Participant').slice(0, 40);
        return { action, object_id, object: { ...object, wbId: object_id, wbAuthor, wbAuthorId: peerId } };
    }

    /** Only what is not kept by the server for who joins later */
    _acceptDrawing({ type, screenOwnerId, points, end }, drawerId) {
        if (!['pen', 'laser'].includes(type) || !this.canDrawOnScreen(screenOwnerId, drawerId)) return null;
        const isInside = (n) => Number.isFinite(n) && n >= 0 && n <= 1;
        const maxPoints = type === 'laser' ? 1 : 128;
        if (!Array.isArray(points) || !points.length || points.length > maxPoints) return null;
        if (!points.every((point) => isInside(point?.x) && isInside(point?.y))) return null;
        return { type, drawerId, screenOwnerId, points: points.map(({ x, y }) => ({ x, y })), end: !!end };
    }

    _acceptFileInfo({ peer_id, broadcast, file }, peerId, { peer_name, peer_avatar }) {
        if (this.isPeerBlocked('files_cant_share', peerId)) return null;
        const { fileName, fileSize, fileType } = file || {};
        // Shown as HTML: these are the same characters refused by the server
        if (typeof fileName !== 'string' || /[\\/?*|:"<>]/.test(fileName)) return null;
        if (!Number.isFinite(fileSize) || fileSize <= 0) return null;
        return {
            peer_name,
            peer_avatar,
            peer_id: String(peer_id ?? ''),
            broadcast: !!broadcast,
            file: { fileName, fileSize, fileType: String(fileType ?? '').replace(/[^\w.+/;= -]/g, '') },
        };
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = PeerMessages;
}
