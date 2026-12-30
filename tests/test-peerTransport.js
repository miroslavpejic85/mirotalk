'use strict';

// npx mocha tests/test-peerTransport.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const sinon = require('sinon');
const { spawn } = require('child_process');
const { io } = require('socket.io-client');
const PeerTransport = require('../public/js/peerTransport');
const PeerMessages = require('../public/js/peerMessages');
const { PeerRelay, getClientConfig } = require('../app/src/peerRelay');

const ROOM = 'room';
const LATENCY_MS = 20;

const drawing = (id) => ({
    type: 'whiteboardObject',
    payload: { peer_uuid: 'secret', action: 'upsert', object_id: id, object: { type: 'path' } },
});
const pointer = (x) => ({ type: 'whiteboardPointer', payload: { peer_uuid: 'secret', x, y: 0, active: true } });

describe('peer transport', () => {
    let clock;
    let room;

    /** Peers with the real transport, connected by fake DataChannels and a fake signaling server */
    class Room {
        constructor(...ids) {
            this.members = new Map();
            this.relays = []; // requests to the server: { from, type, to }
            this.wire = []; // everything sent over the DataChannels
            this.isServerUp = true;
            ids.forEach((id) => this.join(id));
        }

        join(id, { isOld = false } = {}) {
            const member = { id, isOld, received: [], links: {}, isPresenter: false, isLocked: false, blocked: [] };
            const handler = (type) => (payload) => member.received.push({ type, payload });
            const types = ['message', 'whiteboardObject', 'whiteboardPointer', 'whiteboardAction', 'videoPlayer'];
            member.transport = new PeerTransport({
                getMyId: () => id,
                getRoomId: () => ROOM,
                getPeerIds: () => Object.keys(member.links),
                getChannel: (peerId) => member.links[peerId].channel,
                getConnection: (peerId) => member.links[peerId].connection,
                canRelay: () => this.isServerUp,
                relay: (...args) => this.relay(id, ...args),
                sendToServer: (type) => this.relays.push({ from: id, type, to: 'everyone' }),
                handlers: Object.fromEntries(types.map((type) => [type, handler(type)])),
                messages: new PeerMessages({
                    getPeer: (peerId) =>
                        this.members.has(peerId) && {
                            peer_name: `name-${peerId}`,
                            peer_presenter: this.members.get(peerId).isPresenter,
                        },
                    isPeerBlocked: (rule, peerId) => member.blocked.includes(`${rule}:${peerId}`),
                    isWhiteboardLocked: () => member.isLocked,
                    arePointersShown: () => true,
                    canDrawOnScreen: () => true,
                    isGifEnabled: () => true,
                }),
            });
            if (!isOld) member.transport.configure(getClientConfig());
            for (const other of this.members.values()) {
                member.links[other.id] = this.createLink(id, other.id);
                other.links[id] = this.createLink(other.id, id);
            }
            this.members.set(id, member);
            return member;
        }

        leave(id) {
            this.members.get(id).transport.configure(); // stops its timer
            this.members.delete(id);
            for (const { links } of this.members.values()) delete links[id];
        }

        createLink(from, to) {
            const link = { connection: { connectionState: 'connected', sctp: { maxMessageSize: 262144 } } };
            link.channel = {
                readyState: 'open',
                bufferedAmount: 0,
                isStalled: false, // looks fine, but nothing arrives
                send: (data) => {
                    this.wire.push({ from, to, data: JSON.parse(data) });
                    if (link.channel.isStalled) return;
                    setTimeout(() => {
                        const receiver = this.members.get(to);
                        // Old clients ignore the types they don't know
                        if (receiver && !receiver.isOld) receiver.transport.receiveDirect(from, JSON.parse(data));
                    }, LATENCY_MS);
                },
            };
            return link;
        }

        relay(from, type, payload, meta, onResult) {
            this.relays.push({ from, type, to: meta.to });
            if (!this.isServerUp) return onResult?.(null);
            const relayed = meta.to.filter((id) => this.members.has(id));
            const delivered = [];
            for (const id of relayed) {
                setTimeout(() => {
                    const receiver = this.members.get(id);
                    if (!receiver) return;
                    if (receiver.isOld) return receiver.received.push({ type, payload });
                    receiver.transport.receiveRelayed(type, payload, { ...meta, from, room: ROOM }, () =>
                        delivered.push(id)
                    );
                }, LATENCY_MS * 4);
            }
            const isWaiting = relayed.some((id) => this.members.get(id).isOld);
            if (onResult) setTimeout(() => onResult({ relayed, delivered }), isWaiting ? 3000 : LATENCY_MS * 5);
        }

        get(id) {
            return this.members.get(id);
        }

        ids(id, type = 'whiteboardObject') {
            return this.get(id)
                .received.filter((item) => item.type === type)
                .map(({ payload }) => payload.object_id);
        }

        stats(id) {
            return this.get(id).transport.getStats();
        }

        setLink(a, b, change) {
            change(this.get(a).links[b]);
            change(this.get(b).links[a]);
        }

        directMessages() {
            return this.wire.filter(({ data }) => data.op === 'message');
        }
    }

    beforeEach(() => {
        clock = sinon.useFakeTimers({ now: 1_700_000_000_000 });
        sinon.stub(console, 'debug');
    });

    afterEach(() => {
        room?.members.forEach(({ transport }) => transport.configure());
        clock.restore();
        sinon.restore();
    });

    const createRoom = (...ids) => {
        room = new Room(...ids);
        clock.tick(1500); // first heartbeat
        return room;
    };

    it('sends directly between two peers, confirmed and without the server', () => {
        createRoom('ann', 'bob');
        room.get('ann').transport.sendToPeer('bob', drawing('a'));
        room.get('bob').transport.broadcast(drawing('b'));
        clock.tick(100);
        assert.deepEqual([room.ids('bob'), room.ids('ann')], [['a'], ['b']]);
        assert.deepEqual(room.relays, []);
        const { activeChannels, direct, fallback, peers } = room.stats('ann');
        assert.deepEqual([activeChannels, direct, fallback], [1, 1, 0]);
        assert.equal(peers.bob.transport, 'datachannel');
        assert.equal(peers.bob.pending, 0);
        assert.equal(peers.bob.rtt, LATENCY_MS * 2);
    });

    it('puts the complete envelope on the wire, but never the peer_uuid', () => {
        createRoom('ann', 'bob');
        room.get('ann').transport.sendToPeer('bob', drawing('a'));
        const [{ data }] = room.directMessages();
        assert.match(data.id, /^\w+-1$/);
        assert.deepEqual(
            [data.from, data.to, data.room, data.messageType, data.ts],
            ['ann', 'bob', ROOM, 'whiteboardObject', Date.now()]
        );
        assert.equal(data.payload.object_id, 'a');
        assert.equal(JSON.stringify(data).includes('secret'), false);
    });

    it('broadcasts directly to each peer of a bigger room', () => {
        createRoom('ann', 'bob', 'cat', 'dan');
        room.get('ann').transport.broadcast(drawing('a'));
        clock.tick(100);
        for (const id of ['bob', 'cat', 'dan']) assert.deepEqual(room.ids(id), ['a']);
        assert.deepEqual(room.relays, []);
        assert.equal(room.stats('ann').activeChannels, 3);
    });

    it('uses the server only for the peers whose DataChannel failed, in one request', () => {
        createRoom('ann', 'bob', 'cat', 'dan');
        room.setLink('ann', 'bob', ({ channel }) => (channel.readyState = 'closed'));
        room.setLink('ann', 'cat', ({ connection }) => (connection.connectionState = 'failed'));
        room.get('ann').transport.broadcast(drawing('a'));
        clock.tick(200);
        assert.deepEqual(room.relays, [{ from: 'ann', type: 'whiteboardObject', to: ['bob', 'cat'] }]);
        for (const id of ['bob', 'cat', 'dan']) assert.deepEqual(room.ids(id), ['a']);
        const { direct, fallback, peers } = room.stats('ann');
        assert.deepEqual([direct, fallback], [1, 2]);
        assert.deepEqual([peers.bob.transport, peers.dan.transport], ['signaling', 'datachannel']);
    });

    it('uses the server when the DataChannel throws', () => {
        createRoom('ann', 'bob');
        sinon.stub(console, 'warn');
        room.get('ann').links.bob.channel.send = () => {
            throw new Error('buffer full');
        };
        room.get('ann').transport.broadcast(drawing('a'));
        clock.tick(200);
        assert.deepEqual(room.ids('bob'), ['a']);
    });

    it('leaves a congested DataChannel, and goes back to it once the buffer is empty', () => {
        createRoom('ann', 'bob');
        const { channel } = room.get('ann').links.bob;
        channel.bufferedAmount = 2 * 1024 * 1024;
        room.get('ann').transport.broadcast(drawing('a'));
        assert.equal(room.stats('ann').peers.bob.isCongested, true);
        assert.ok(room.stats('ann').congested > 0);
        clock.tick(200);
        assert.equal(room.relays.length, 1);

        channel.bufferedAmount = 0;
        room.get('ann').transport.broadcast(drawing('b'));
        clock.tick(200);
        assert.equal(room.relays.length, 1);
        assert.deepEqual(room.ids('bob'), ['a', 'b']);
    });

    it('keeps the order when it moves between the transports, without duplicates', () => {
        createRoom('ann', 'bob');
        const { transport, links } = room.get('ann');
        transport.broadcast(drawing('1')); // still travelling when the next one needs the server
        links.bob.channel.bufferedAmount = 2 * 1024 * 1024;
        transport.broadcast(drawing('2'));
        links.bob.channel.bufferedAmount = 0;
        transport.broadcast(drawing('3')); // would overtake 2 if sent directly
        clock.tick(200);
        transport.broadcast(drawing('4'));
        clock.tick(200);
        assert.deepEqual(room.ids('bob'), ['1', '2', '3', '4']);
        assert.equal(room.stats('bob').duplicates, 1);
        assert.equal(room.relays.length, 3); // 1 again, 2 and 3
        assert.equal(room.stats('ann').peers.bob.pending, 0);
    });

    it('sends again through the server what a stalled DataChannel lost, then recovers by itself', () => {
        createRoom('ann', 'bob');
        room.setLink('ann', 'bob', ({ channel }) => (channel.isStalled = true));
        room.get('ann').transport.broadcast(drawing('a'));
        clock.tick(3000);
        assert.deepEqual(room.ids('bob'), []);
        clock.tick(3000);
        assert.deepEqual(room.ids('bob'), ['a']);
        assert.equal(room.stats('ann').retries, 1);
        assert.equal(room.stats('ann').activeChannels, 0);

        room.setLink('ann', 'bob', ({ channel }) => (channel.isStalled = false));
        clock.tick(1500);
        room.relays = [];
        room.get('ann').transport.broadcast(drawing('b'));
        clock.tick(100);
        assert.deepEqual(room.ids('bob'), ['a', 'b']);
        assert.deepEqual(room.relays, []);
    });

    it('notices a stale DataChannel with the heartbeat', () => {
        createRoom('ann', 'bob');
        clock.tick(60000);
        assert.equal(room.stats('ann').activeChannels, 1);
        room.setLink('ann', 'bob', ({ channel }) => (channel.isStalled = true));
        clock.tick(16000);
        assert.equal(room.stats('ann').activeChannels, 0);
        room.get('ann').transport.broadcast(pointer(1));
        clock.tick(200);
        assert.equal(room.get('bob').received.length, 1);
    });

    it('waits when no transport is available, and works without the server when the peers are connected', () => {
        createRoom('ann', 'bob');
        room.isServerUp = false;
        room.get('ann').transport.broadcast(drawing('a'));
        clock.tick(100);
        assert.deepEqual(room.ids('bob'), ['a']);

        room.setLink('ann', 'bob', ({ connection }) => (connection.connectionState = 'disconnected'));
        room.get('ann').transport.broadcast(drawing('b'));
        room.get('ann').transport.broadcast(drawing('c'));
        clock.tick(3000);
        assert.deepEqual(room.ids('bob'), ['a']);
        assert.equal(room.stats('ann').peers.bob.pending, 2);
        room.setLink('ann', 'bob', ({ connection }) => (connection.connectionState = 'connected'));
        clock.tick(2000);
        assert.deepEqual(room.ids('bob'), ['a', 'b', 'c']);
        assert.deepEqual(room.relays, []);
    });

    it('does not let a message for the server hold the others while the server is down', () => {
        createRoom('ann', 'bob');
        room.isServerUp = false;
        const { transport } = room.get('ann');
        const open = { type: 'videoPlayer', payload: { video_action: 'open', video_src: 'https://example.com/a.mp4' } };
        transport.broadcast(open);
        transport.broadcast(drawing('a'));
        transport.broadcast(drawing('b'));
        clock.tick(3000);
        assert.deepEqual(room.ids('bob'), ['a', 'b']);
        assert.equal(room.stats('ann').peers.bob.pending, 1);
        room.isServerUp = true;
        clock.tick(2000);
        assert.deepEqual(
            room.relays.map(({ type }) => type),
            ['videoPlayer']
        );
        assert.equal(room.get('bob').received.length, 3);
        assert.equal(room.stats('ann').peers.bob.pending, 0);
    });

    it('gives up on a message too old to matter', () => {
        createRoom('ann', 'bob');
        room.isServerUp = false;
        room.setLink('ann', 'bob', ({ connection }) => (connection.connectionState = 'failed'));
        room.get('ann').transport.broadcast(drawing('a'));
        clock.tick(PeerTransport.MESSAGE_TTL_MS + 2000);
        assert.equal(room.stats('ann').failed, 1);
        assert.equal(room.stats('ann').peers.bob.pending, 0);
    });

    it('never confirms nor repeats a pointer position, and drops the ones overtaken', () => {
        createRoom('ann', 'bob');
        const { transport, links } = room.get('ann');
        room.wire = [];
        links.bob.channel.bufferedAmount = 2 * 1024 * 1024;
        transport.broadcast(pointer(1));
        links.bob.channel.bufferedAmount = 0;
        clock.tick(5);
        transport.broadcast(pointer(2)); // arrives first
        clock.tick(200);
        assert.deepEqual(
            room.get('bob').received.map(({ payload }) => payload.x),
            [2]
        );
        assert.equal(room.wire.filter(({ data }) => data.op === 'ack').length, 0);
        assert.equal(room.stats('ann').peers.bob.pending, 0);
    });

    it('follows the peers that join and leave', () => {
        createRoom('ann', 'bob');
        const { transport } = room.get('ann');
        room.join('cat');
        transport.broadcast(drawing('a')); // not checked yet: through the server
        clock.tick(1500);
        assert.deepEqual(room.relays, [{ from: 'ann', type: 'whiteboardObject', to: ['cat'] }]);
        transport.broadcast(drawing('b'));
        room.leave('bob');
        transport.broadcast(drawing('c'));
        clock.tick(1500);
        assert.deepEqual(room.ids('cat'), ['a', 'b', 'c']);
        assert.equal(room.relays.length, 1);
        assert.deepEqual(Object.keys(room.stats('ann').peers), ['cat']);
        assert.equal(transport.peers.has('bob'), false);
    });

    it('reaches old clients once, through the server', () => {
        createRoom('ann', 'bob');
        room.join('old', { isOld: true });
        clock.tick(3000);
        room.get('ann').transport.broadcast(drawing('a'));
        clock.tick(20000);
        assert.deepEqual(room.ids('old'), ['a']);
        assert.deepEqual(room.ids('bob'), ['a']);
        assert.deepEqual(room.relays, [{ from: 'ann', type: 'whiteboardObject', to: ['old'] }]);
        assert.equal(room.stats('ann').peers.old.pending, 0);
    });

    it('accepts the messages of old clients, without an envelope', () => {
        createRoom('ann', 'bob');
        room.get('bob').transport.receiveRelayed('whiteboardObject', { object_id: 'a' });
        room.get('bob').transport.receiveRelayed('whiteboardObject', { object_id: 'a' });
        assert.deepEqual(room.ids('bob'), ['a', 'a']);
    });

    it('sends everything to the server when it is off, or the server does not know it', () => {
        createRoom('ann', 'bob');
        const { transport } = room.get('ann');
        for (const config of [undefined, { enabled: false }]) {
            room.relays = [];
            transport.configure(config);
            transport.broadcast(drawing('a'));
            assert.deepEqual(room.relays, [{ from: 'ann', type: 'whiteboardObject', to: 'everyone' }]);
        }
        assert.deepEqual(room.directMessages(), []);
    });

    it('leaves to the server what is too big or needs its checks, then goes back to the DataChannel', () => {
        createRoom('ann', 'bob');
        room.get('ann').isPresenter = true;
        const { transport } = room.get('ann');
        const big = drawing('big');
        big.payload.object.src = `data:image/png;base64,${'a'.repeat(300000)}`;
        const messages = [
            big,
            { type: 'videoPlayer', payload: { video_action: 'open', video_src: 'https://example.com/a.mp4' } },
            { type: 'whiteboardAction', payload: { action: 'lock' } },
            { type: 'whiteboardObject', payload: { ...drawing('url').payload, object: { src: 'http://10.0.0.1/' } } },
        ];
        for (const message of messages) {
            transport.broadcast(message);
            clock.tick(200);
        }
        assert.equal(room.relays.length, messages.length);
        assert.deepEqual(room.directMessages(), []);
        assert.equal(room.get('bob').received.length, messages.length);
        transport.broadcast(drawing('a'));
        clock.tick(100);
        assert.equal(room.relays.length, messages.length);
    });

    describe('direct messages of a modified client', () => {
        const accepted = (type, payload, change = () => {}) => {
            createRoom('ann', 'bob');
            const bob = room.get('bob');
            change(bob, room.get('ann'));
            const id = `x-${Math.random()}`;
            bob.transport.receiveDirect('ann', {
                op: 'message',
                id,
                from: 'ann',
                room: ROOM,
                messageType: type,
                payload,
            });
            return bob.received[0]?.payload ?? null;
        };
        const lock = (bob) => (bob.isLocked = true);
        const lockForPresenter = (bob, ann) => (bob.isLocked = ann.isPresenter = true);

        it('shows the real sender', () => {
            const { object } = accepted('whiteboardObject', {
                action: 'upsert',
                object_id: 'a',
                object: { wbAuthor: 'fake', wbAuthorId: 'cat' },
            });
            assert.deepEqual([object.wbAuthor, object.wbAuthorId], ['name-ann', 'ann']);
            assert.equal(
                accepted('message', { type: 'roomEmoji', emoji: 'x', peer_name: 'fake' }).peer_name,
                'name-ann'
            );
        });

        it('refuses another sender or room', () => {
            createRoom('ann', 'bob');
            const message = { op: 'message', id: 'x', messageType: 'whiteboardObject', payload: drawing('a').payload };
            const { transport, received } = room.get('bob');
            transport.receiveDirect('ann', { ...message, from: 'cat', room: ROOM });
            transport.receiveDirect('ann', { ...message, from: 'ann', room: 'other' });
            assert.deepEqual(received, []);
        });

        it('follows the whiteboard lock, the presenter role and the moderation rules', () => {
            const { payload } = drawing('a');
            assert.ok(accepted('whiteboardObject', payload));
            assert.equal(accepted('whiteboardObject', payload, lock), null);
            assert.ok(accepted('whiteboardObject', payload, lockForPresenter));
            const block = (rule) => (bob) => bob.blocked.push(`${rule}:ann`);
            assert.equal(accepted('whiteboardObject', payload, block('whiteboard_cant_use')), null);
            assert.equal(accepted('message', { type: 'roomEmoji', emoji: 'x' }, block('reactions_cant_send')), null);
            assert.equal(accepted('whiteboardAction', { action: 'clear' }), null);
            assert.ok(accepted('whiteboardAction', { action: 'clear' }, lockForPresenter));
        });

        it('refuses what must be checked by the server', () => {
            assert.equal(accepted('whiteboardAction', { action: 'unlock' }, lockForPresenter), null);
            assert.equal(accepted('videoPlayer', { video_action: 'open', video_src: 'http://10.0.0.1/a.mp4' }), null);
            const image = { type: 'group', objects: [{ type: 'image', src: 'http://10.0.0.1/a.png' }] };
            assert.equal(accepted('whiteboardObject', { action: 'upsert', object_id: 'a', object: image }), null);
            for (const object of [
                { type: 'path', sourcePath: 'http://10.0.0.1/a.svg' },
                { type: 'group', objects: 'http://10.0.0.1/a.svg' },
            ]) {
                assert.equal(accepted('whiteboardObject', { action: 'upsert', object_id: 'a', object }), null);
            }
            const wbCanvasJson = JSON.stringify({ objects: [image] });
            assert.equal(
                new PeerMessages({ getPeer: () => ({}) }).accept('wbCanvasToJson', { wbCanvasJson }, 'ann'),
                null
            );
        });

        it('refuses file names that are not plain text', () => {
            const messages = new PeerMessages({ getPeer: () => ({ peer_name: 'Ann' }), isPeerBlocked: () => false });
            const accept = (file) => messages.accept('fileInfo', { broadcast: true, file }, 'ann');
            assert.equal(accept({ fileName: '<img src=x>', fileSize: 1, fileType: '' }), null);
            const { file } = accept({ fileName: 'a.txt', fileSize: 1, fileType: '<b>text/plain' });
            assert.deepEqual(file, { fileName: 'a.txt', fileSize: 1, fileType: 'btext/plain' });
        });
    });

    it('keeps the settings within limits that work', () => {
        assert.equal(getClientConfig().enabled, true);
        const config = getClientConfig({
            enabled: false,
            maxBufferedKB: 1,
            heartbeatInterval: 10,
            heartbeatTimeout: 5,
        });
        assert.deepEqual(config, {
            enabled: false,
            maxBufferedAmount: 16384,
            heartbeatInterval: 10000,
            heartbeatTimeout: 20000,
            ackTimeout: 4000,
        });
    });
});

describe('whiteboard lock after joining again', () => {
    const client = fs.readFileSync(path.join(__dirname, '../public/js/client.js'), 'utf8');
    const start = client.indexOf('function syncWhiteboardLock(');
    const source = client.slice(start, client.indexOf('\n}\n', start) + 3);

    function sync({ isPresenter, wbIsLock, server }) {
        const calls = [];
        const context = vm.createContext({
            isPresenter,
            wbIsLock,
            getWhiteboardAction: (action) => ({ action }),
            sendToServer: (type, { action }) => calls.push(`server:${action}`),
            handleWhiteboardAction: ({ action }) => calls.push(action),
        });
        vm.runInContext(source, context);
        context.syncWhiteboardLock(server);
        return calls;
    }

    it('follows the server, and only a presenter restores a lock the server lost', () => {
        assert.deepEqual(sync({ isPresenter: false, wbIsLock: false, server: true }), ['lock']);
        assert.deepEqual(sync({ isPresenter: false, wbIsLock: true, server: false }), ['unlock']);
        assert.deepEqual(sync({ isPresenter: true, wbIsLock: true, server: false }), ['server:lock']);
        assert.deepEqual(sync({ isPresenter: true, wbIsLock: true, server: true }), []);
        assert.deepEqual(sync({ isPresenter: false, wbIsLock: true, server: undefined }), []);
    });
});

describe('peer transport: signaling server fallback', function () {
    this.timeout(30000);

    const PORT = 3131;
    const BASE = `http://localhost:${PORT}`;
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const peers = {};
    let serverProcess;

    before(async () => {
        serverProcess = spawn(process.execPath, [path.join(__dirname, '../app/src/server.js')], {
            env: {
                ...process.env,
                PORT: String(PORT),
                JWT_KEY: 'test-jwt-key-0123456789-abcdefghijklmnop',
                HOST_PROTECTED: 'false',
                HOST_USER_AUTH: 'false',
                NGROK_ENABLED: 'false',
                SENTRY_ENABLED: 'false',
                IP_LOOKUP_ENABLED: 'false',
                OIDC_ENABLED: 'false',
                LOBBY_ENABLED: 'false',
            },
            stdio: 'ignore',
        });
        for (let i = 0; i < 100; i++) {
            if (await fetch(BASE, { redirect: 'manual' }).catch(() => null)) break;
            await sleep(100);
        }
        for (const name of ['ann', 'bob', 'cat', 'old']) await join(name);
    });

    after(() => {
        Object.values(peers).forEach(({ socket }) => socket.disconnect());
        serverProcess.kill('SIGKILL');
    });

    beforeEach(() => Object.values(peers).forEach((peer) => (peer.received = [])));

    async function join(name) {
        const socket = io(BASE, { transports: ['websocket'], reconnection: false, forceNew: true });
        const peer = (peers[name] = { socket, received: [] });
        await new Promise((resolve, reject) => socket.once('connect', resolve).once('connect_error', reject));
        for (const event of ['whiteboardObject', 'fileInfo']) {
            socket.on(event, (payload, meta, ack) => {
                peer.received.push({ payload, meta });
                if (name !== 'old') ack?.();
            });
        }
        peer.info = await new Promise((resolve) => {
            socket.once('serverInfo', resolve);
            socket.emit('join', { channel: ROOM, peer_uuid: `uuid-${name}`, peer_name: name, peer_info: {} });
        });
        return peer;
    }

    const object = (from, id = 'o') => ({
        room_id: ROOM,
        peer_name: from,
        peer_uuid: `uuid-${from}`,
        action: 'upsert',
        object_id: id,
        object: { type: 'path' },
    });
    const send = (from, type, payload, meta) =>
        new Promise((resolve) => peers[from].socket.emit(type, payload, meta, resolve));
    const id = (name) => peers[name].socket.id;

    it('tells the clients how to use the transport', () => {
        assert.equal(peers.ann.info.data_transport.enabled, true);
        assert.equal(peers.ann.info.whiteboard_locked, false);
    });

    it('relays only to the peers asked for, with the real sender, and tells who received it', async () => {
        const meta = { id: 'm1', ts: 5, to: [id('bob')], from: 'fake' };
        const result = await send('ann', 'whiteboardObject', object('ann'), meta);
        assert.deepEqual(result, { relayed: [id('bob')], delivered: [id('bob')] });
        assert.deepEqual(peers.bob.received[0].meta, { id: 'm1', from: id('ann'), ts: 5, room: ROOM });
        assert.equal('peer_uuid' in peers.bob.received[0].payload, false);
        assert.deepEqual([peers.cat.received, peers.ann.received], [[], []]);
    });

    it('also for what is meant for one peer', async () => {
        const payload = {
            room_id: ROOM,
            peer_id: id('cat'),
            broadcast: false,
            file: { fileName: 'a.txt', fileSize: 1 },
        };
        const result = await send('ann', 'fileInfo', payload, { id: 'm2', to: [id('cat')] });
        assert.deepEqual(result.delivered, [id('cat')]);
        assert.equal(peers.cat.received[0].payload.peer_name, 'ann');
        assert.deepEqual(peers.bob.received, []);
    });

    it('answers even when a peer never confirms', async () => {
        const meta = { id: 'm3', to: [id('bob'), id('old')] };
        const result = await send('ann', 'whiteboardObject', object('ann'), meta);
        assert.deepEqual(result, { relayed: [id('bob'), id('old')], delivered: [id('bob')] });
    });

    it('sends to the whole room, as before, what comes from an old client', async () => {
        peers.old.socket.emit('whiteboardObject', object('old'));
        await sleep(200);
        for (const name of ['ann', 'bob', 'cat']) {
            assert.equal(peers[name].received.length, 1);
            assert.equal(peers[name].received[0].meta, undefined);
        }
    });

    it('keeps the checks: room members only, locked whiteboard, and who joins later knows about the lock', async () => {
        const to = [id('ann'), id('cat')];
        const stranger = await send(
            'bob',
            'whiteboardObject',
            { ...object('bob'), room_id: 'other' },
            { id: 'm4', to }
        );
        assert.deepEqual(stranger, { relayed: [], delivered: [] });

        const lock = { room_id: ROOM, peer_name: 'ann', peer_uuid: 'uuid-ann', action: 'lock' };
        await send('ann', 'whiteboardAction', lock, { id: 'm5', to: [] });
        const blocked = await send('bob', 'whiteboardObject', object('bob'), { id: 'm6', to });
        assert.deepEqual(blocked, { relayed: [], delivered: [] });
        assert.deepEqual([peers.ann.received, peers.cat.received], [[], []]);
        assert.equal((await join('late')).info.whiteboard_locked, true);
    });

    it('ignores a request that is not valid', () => {
        for (const meta of [undefined, null, () => {}, {}, { id: 1 }, { id: '' }, { id: 'a'.repeat(65) }]) {
            assert.equal(PeerRelay.parse('ann', meta), null);
        }
    });
});
