'use strict';

/**
 * Messages between the peers of the room: directly over the DataChannel when it is healthy, otherwise through the
 * signaling server and only for the peers that need it. The callers don't know which way a message takes.
 *
 * Envelope: { id, from, to?, room, type, ts, payload }
 *   DataChannel  { ...envelope, op: 'message', type: 'transport', messageType }, answered with { type: 'transport', op: 'ack', id }
 *   Socket.IO    emit(type, payload, { id, ts, to: [peer ids] }): the usual event, same payload as ever
 *
 * Order: each peer has a queue with the messages it did not confirm yet. Moving to another transport sends the queue
 * again first, in order, and the peer ignores the copies by their id.
 *
 * Diagnostics: peerTransport.getStats() in the browser console.
 */

const PEER_TRANSPORT_DEFAULTS = {
    enabled: false,
    maxBufferedAmount: 1024 * 1024, // bytes waiting in a DataChannel before using the server
    heartbeatInterval: 5000,
    heartbeatTimeout: 15000, // without an answer the DataChannel is not used
    ackTimeout: 4000, // without a confirmation the message is sent again
};

class PeerTransport {
    static TICK_MS = 1000;
    static MESSAGE_TTL_MS = 30000;
    static MAX_ATTEMPTS = 5;
    static MAX_QUEUE = 200; // per peer
    static MAX_SEEN = 5000;
    static DEFAULT_MESSAGE_SIZE = 65535; // when the browser does not tell the limit

    /**
     * @param {object} options
     * @param {function} options.getMyId () => string
     * @param {function} options.getRoomId () => string
     * @param {function} options.getPeerIds () => string[] peers of the room, except me
     * @param {function} options.getChannel (peer_id) => RTCDataChannel I send with
     * @param {function} options.getConnection (peer_id) => RTCPeerConnection
     * @param {function} options.canRelay (peer_id) => boolean, the signaling server can reach the peer
     * @param {function} options.relay (type, payload, meta, onResult?) => void, onResult({ relayed, delivered } | null)
     * @param {function} options.sendToServer (type, payload) => void, used when the transport is off
     * @param {object} options.messages PeerMessages: what can go directly and what is accepted from a peer
     * @param {object} options.handlers { type: (payload) => void }
     */
    constructor(options) {
        Object.assign(this, options);
        this.config = { ...PEER_TRANSPORT_DEFAULTS };
        this.peers = new Map();
        this.seen = new Set();
        this.sequence = 0;
        this.idPrefix = Math.random().toString(36).slice(2, 10);
        this.stats = { direct: 0, fallback: 0, duplicates: 0, retries: 0, failed: 0, congested: 0 };
        this.timer = null;
    }

    /**
     * @param {object} [config] from the server info, missing when the server does not support it
     */
    configure(config) {
        this.config = { ...PEER_TRANSPORT_DEFAULTS, ...config };
        clearInterval(this.timer);
        this.timer = this.config.enabled ? setInterval(() => this.tick(), PeerTransport.TICK_MS) : null;
    }

    /**
     * @param {string} peerId
     * @param {object} message { type, payload }
     */
    sendToPeer(peerId, message) {
        this._send([peerId], message, peerId);
    }

    /**
     * @param {object} message { type, payload }
     */
    broadcast(message) {
        this._send(this.getPeerIds(), message);
    }

    _send(peerIds, { type, payload }, to) {
        if (!peerIds.length) return;
        if (!this.config.enabled) return this.sendToServer(type, payload);

        const envelope = { id: `${this.idPrefix}-${++this.sequence}`, room: this.getRoomId(), type, ts: Date.now() };
        const directPayload = this.messages.toDirect(type, payload);
        const data =
            directPayload &&
            JSON.stringify({
                ...envelope,
                from: this.getMyId(),
                to,
                payload: directPayload,
                op: 'message',
                // The messages of the DataChannel are told apart by their type
                type: 'transport',
                messageType: type,
            });
        const message = {
            ...envelope,
            sequence: this.sequence,
            payload,
            data,
            size: data ? new TextEncoder().encode(data).length : 0,
            isVolatile: this.messages.isVolatile(type, payload),
        };

        const relays = new Map();
        for (const peerId of peerIds) {
            message.isVolatile ? this._sendVolatile(peerId, message, relays) : this._enqueue(peerId, message, relays);
        }
        this._relay(relays);
    }

    /** Only the last one matters (e.g. a pointer position): never confirmed nor sent again */
    _sendVolatile(peerId, message, relays) {
        if (this._isUsable(peerId) && this._fits(peerId, message) && this._sendData(peerId, message.data)) {
            this.stats.direct++;
        } else if (this.canRelay(peerId)) {
            this._addRelay(relays, message, peerId);
        }
    }

    _enqueue(peerId, message, relays) {
        const { queue } = this._getPeer(peerId);
        if (queue.length >= PeerTransport.MAX_QUEUE) {
            queue.shift();
            this.stats.failed++;
        }
        queue.push({ message, via: null, sentAt: 0, attempts: 0 });
        this._flush(peerId, relays);
    }

    /** Send what is in the queue of a peer and was not sent yet with the current transport */
    _flush(peerId, relays) {
        const peer = this._getPeer(peerId);
        const via = this._getRoute(peerId);
        if (via !== peer.via) {
            console.debug('[PeerTransport] route', { peerId, from: peer.via, to: via });
            peer.via = via;
        }
        if (!via) return; // tried again later, see tick()

        for (const entry of peer.queue) {
            if (entry.via === via) continue;
            if (via === 'direct') {
                if (!this._fits(peerId, entry.message)) continue;
                if (!this._sendData(peerId, entry.message.data)) {
                    peer.aliveAt = 0;
                    return this._flush(peerId, relays);
                }
                this.stats.direct++;
            } else {
                this._addRelay(relays, entry.message, peerId);
            }
            if (entry.attempts++) this.stats.retries++;
            entry.via = via;
            entry.sentAt = Date.now();
        }
    }

    /**
     * @param {string} peerId
     * @returns {'direct'|'server'|null}
     */
    _getRoute(peerId) {
        const { queue } = this._getPeer(peerId);
        const canRelay = this.canRelay(peerId);
        // What the server is still delivering must not be overtaken by the next messages
        const isRelaying = canRelay && queue.some(({ via }) => via === 'server');
        // Without the server, what only it can deliver waits alone (see _flush)
        const isDirect =
            this._isUsable(peerId) && (!canRelay || queue.every((entry) => this._fits(peerId, entry.message)));
        if (isDirect && !isRelaying) return 'direct';
        return canRelay ? 'server' : null;
    }

    _isConnected(peerId) {
        const channel = this.getChannel(peerId);
        const connection = this.getConnection(peerId);
        if (channel?.readyState !== 'open' || !connection) return false;
        const { connectionState, iceConnectionState } = connection;
        return connectionState
            ? connectionState === 'connected'
            : ['connected', 'completed'].includes(iceConnectionState);
    }

    _isCongested(peerId) {
        return this.getChannel(peerId)?.bufferedAmount > this.config.maxBufferedAmount;
    }

    _isUsable(peerId) {
        const isAlive = Date.now() - this._getPeer(peerId).aliveAt < this.config.heartbeatTimeout;
        if (!isAlive || !this._isConnected(peerId)) return false;
        if (!this._isCongested(peerId)) return true;
        this.stats.congested++;
        return false;
    }

    _fits(peerId, message) {
        const limit = this.getConnection(peerId)?.sctp?.maxMessageSize || PeerTransport.DEFAULT_MESSAGE_SIZE;
        return !!message.data && message.size <= limit;
    }

    _sendData(peerId, data) {
        try {
            const channel = this.getChannel(peerId);
            if (channel?.readyState !== 'open') return false;
            channel.send(data);
            return true;
        } catch (err) {
            console.warn('[PeerTransport] DataChannel send', err);
            return false;
        }
    }

    _sendControl(peerId, data) {
        return this._sendData(peerId, JSON.stringify({ type: 'transport', ...data }));
    }

    _addRelay(relays, message, peerId) {
        this.stats.fallback++;
        if (!relays.has(message)) relays.set(message, []);
        relays.get(message).push(peerId);
    }

    /** One request for all the peers that need the same message, the server sends it only to them */
    _relay(relays) {
        [...relays]
            .sort(([a], [b]) => a.sequence - b.sequence)
            .forEach(([message, peerIds]) => {
                const { id, ts, type, payload, isVolatile } = message;
                const onResult = isVolatile ? undefined : (result) => this._onRelayed(message, peerIds, result);
                this.relay(type, payload, { id, ts, to: peerIds }, onResult);
            });
    }

    _onRelayed(message, peerIds, result) {
        for (const peerId of peerIds) {
            const peer = this.peers.get(peerId);
            const entry = peer?.queue.find((item) => item.message === message);
            if (entry?.via !== 'server') continue;
            const isDelivered = !!result?.delivered?.includes(peerId);
            const isRejected = !!result && !result.relayed?.includes(peerId);
            if (isDelivered) peer.canConfirm = true;
            // An old client never confirms, and would process the copies
            if (isDelivered || isRejected || !peer.canConfirm) this._remove(peer, message.id);
            else entry.via = null;
        }
    }

    _remove(peer, id) {
        peer.queue = peer.queue.filter(({ message }) => message.id !== id);
    }

    _getPeer(peerId) {
        if (!this.peers.has(peerId)) {
            this.peers.set(peerId, {
                queue: [],
                via: null,
                aliveAt: 0, // last answer over the DataChannel
                pingAt: 0,
                rtt: null,
                canConfirm: false,
                volatileAt: {},
            });
        }
        return this.peers.get(peerId);
    }

    /** The DataChannel of a peer is open: check it now */
    ping(peerId) {
        if (!this.config.enabled || !this._isConnected(peerId)) return;
        this._getPeer(peerId).pingAt = Date.now();
        this._sendControl(peerId, { op: 'ping', ts: Date.now() });
    }

    tick() {
        const now = Date.now();
        const { heartbeatInterval, heartbeatTimeout, ackTimeout } = this.config;
        const peerIds = this.getPeerIds();
        const relays = new Map();

        for (const peerId of this.peers.keys()) {
            if (!peerIds.includes(peerId)) this.peers.delete(peerId);
        }

        for (const peerId of peerIds) {
            const peer = this._getPeer(peerId);
            // Not answering yet, or no longer: check more often to go back to the DataChannel soon
            const isAlive = now - peer.aliveAt < heartbeatTimeout;
            if (!isAlive || now - peer.pingAt >= heartbeatInterval) this.ping(peerId);

            const count = peer.queue.length;
            peer.queue = peer.queue.filter(
                ({ message, attempts, via }) =>
                    now - message.ts < PeerTransport.MESSAGE_TTL_MS &&
                    (via !== null || attempts < PeerTransport.MAX_ATTEMPTS)
            );
            this.stats.failed += count - peer.queue.length;

            if (peer.queue.some(({ via, sentAt }) => via === 'direct' && now - sentAt >= ackTimeout)) {
                // Not used again until it answers
                peer.aliveAt = 0;
                peer.queue.forEach((entry) => entry.via === 'direct' && (entry.via = null));
            }
            if (peer.queue.some(({ via }) => via === null)) this._flush(peerId, relays);
        }
        this._relay(relays);
    }

    /**
     * Message of the transport received over a DataChannel
     * @param {string} peerId owner of the DataChannel, the only identity to trust
     * @param {object} data
     */
    receiveDirect(peerId, data) {
        if (!this.config.enabled) return;
        const peer = this._getPeer(peerId);
        switch (data.op) {
            case 'ping':
                this._sendControl(peerId, { op: 'pong', ts: data.ts });
                break;
            case 'pong':
                if (Number.isFinite(data.ts)) peer.rtt = Math.max(0, Date.now() - data.ts);
                peer.aliveAt = Date.now();
                peer.canConfirm = true;
                break;
            case 'ack':
                peer.aliveAt = Date.now();
                this._remove(peer, data.id);
                break;
            case 'message':
                this._receiveMessage(peerId, data);
                break;
            default:
                break;
        }
    }

    _receiveMessage(peerId, { id, from, room, messageType: type, ts, payload }) {
        if (from !== peerId || room !== this.getRoomId() || !Object.hasOwn(this.handlers, type)) return;
        const isVolatile = this.messages.isVolatile(type, payload);
        if (!isVolatile) this._sendControl(peerId, { op: 'ack', id });
        if (!this._isNew({ id, from, type, ts, isVolatile })) return;
        // The server did not check it: same rules here
        const accepted = this.messages.accept(type, payload, peerId);
        if (accepted) this._handle(type, accepted);
    }

    /**
     * Message received from the signaling server, already checked by it
     * @param {string} type
     * @param {object} payload
     * @param {object} [meta] { id, from, room, ts }, missing from old clients and from the server itself
     * @param {function} [ack]
     */
    receiveRelayed(type, payload, meta, ack) {
        if (typeof ack === 'function') ack();
        if (meta?.id) {
            const isVolatile = this.messages.isVolatile(type, payload);
            if (!this._isNew({ id: meta.id, from: meta.from, type, ts: meta.ts, isVolatile })) return;
        }
        this._handle(type, payload);
    }

    _handle(type, payload) {
        try {
            this.handlers[type](payload);
        } catch (err) {
            console.error('[PeerTransport] handler', type, err);
        }
    }

    /** @returns {boolean} false for a copy, or for a volatile message overtaken by a newer one */
    _isNew({ id, from, type, ts, isVolatile }) {
        if (typeof id !== 'string' || !id || id.length > 64) return false;
        const key = `${from}:${id}`;
        if (this.seen.has(key)) {
            this.stats.duplicates++;
            return false;
        }
        this.seen.add(key);
        if (this.seen.size > PeerTransport.MAX_SEEN) this.seen.delete(this.seen.values().next().value);

        if (!isVolatile) return true;
        const { volatileAt } = this._getPeer(from);
        if (ts < volatileAt[type]) return false;
        volatileAt[type] = ts;
        return true;
    }

    /**
     * @returns {object} counters since the page was opened, and the current state of each peer
     */
    getStats() {
        const peers = {};
        let activeChannels = 0;
        for (const peerId of this.getPeerIds()) {
            const { queue, aliveAt, rtt } = this._getPeer(peerId);
            const isAlive = Date.now() - aliveAt < this.config.heartbeatTimeout && this._isConnected(peerId);
            const isCongested = this._isCongested(peerId);
            if (isAlive) activeChannels++;
            peers[peerId] = {
                transport: this.config.enabled && isAlive && !isCongested ? 'datachannel' : 'signaling',
                bufferedAmount: this.getChannel(peerId)?.bufferedAmount ?? 0,
                isCongested,
                pending: queue.length,
                rtt,
            };
        }
        return { enabled: this.config.enabled, activeChannels, ...this.stats, peers };
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = PeerTransport;
}
