'use strict';

/**
 * Fallback of the messages that the peers exchange directly over the DataChannels (public/js/peerTransport.js).
 *
 * They are the usual room events, with the same payload and the same checks. A client that knows the transport adds
 * { id, ts, to } so the message goes only to the peers it can't reach, and can ask to know who received it.
 */

const ACK_TIMEOUT_MS = 3000;
const MAX_ID_LENGTH = 64;
const MAX_TARGETS = 1000;

class PeerRelay {
    /**
     * @param {string} from server-controlled socket.id of the sender
     * @param {object} meta { id, ts, to } from the client
     * @param {function} [ack] the sender wants to know who received it
     */
    constructor(from, { id, ts, to }, ack) {
        this.meta = { id, from, ts: Number.isFinite(ts) ? ts : Date.now() };
        this.targets = Array.isArray(to) ? new Set(to.slice(0, MAX_TARGETS)) : null;
        this.ack = typeof ack === 'function' ? ack : null;
        this.relayed = [];
        this.deliveries = [];
    }

    /**
     * @returns {PeerRelay|null} null for a client without the transport: the message goes to the whole room as is
     */
    static parse(from, meta, ack) {
        const isValid = typeof meta?.id === 'string' && meta.id.length > 0 && meta.id.length <= MAX_ID_LENGTH;
        return isValid ? new PeerRelay(from, meta, ack) : null;
    }

    isTarget(peer_id) {
        return !this.targets || this.targets.has(peer_id);
    }

    /**
     * @param {object} peerSocket
     * @param {string} room_id
     * @param {string} msg
     * @param {object} config
     */
    emit(peerSocket, room_id, msg, config) {
        const meta = { ...this.meta, room: room_id };
        if (!this.ack) return peerSocket.emit(msg, config, meta);
        this.relayed.push(peerSocket.id);
        this.deliveries.push(
            peerSocket
                .timeout(ACK_TIMEOUT_MS)
                .emitWithAck(msg, config, meta)
                .then(
                    () => peerSocket.id,
                    () => null // disconnected, or an old client that never answers
                )
        );
    }

    /** The message was handled: relayed is empty when it was not allowed, so the sender does not try again */
    async confirm() {
        if (!this.ack) return;
        const delivered = (await Promise.all(this.deliveries)).filter(Boolean);
        this.ack({ relayed: this.relayed, delivered });
    }
}

/**
 * Transport settings sent to the clients. Milliseconds and bytes, with limits that keep it working.
 * @param {object} [settings] config.dataTransport, missing in older config files
 * @returns {object}
 */
function getClientConfig(settings = {}) {
    const atLeast = (value, min, fallback) => (Number.isFinite(value) && value > 0 ? Math.max(value, min) : fallback);
    const heartbeatInterval = atLeast(settings.heartbeatInterval * 1000, 1000, 5000);
    return {
        enabled: settings.enabled !== false,
        maxBufferedAmount: atLeast(settings.maxBufferedKB * 1024, 16 * 1024, 1024 * 1024),
        heartbeatInterval,
        // Some answers can be late
        heartbeatTimeout: Math.max(atLeast(settings.heartbeatTimeout * 1000, 1000, 15000), heartbeatInterval * 2),
        ackTimeout: atLeast(settings.ackTimeout * 1000, 1000, 4000),
    };
}

module.exports = { PeerRelay, getClientConfig, ACK_TIMEOUT_MS };
