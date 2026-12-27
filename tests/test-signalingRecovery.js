'use strict';

// npx mocha tests/test-signalingRecovery.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const sinon = require('sinon');
const { spawn } = require('child_process');
const { io } = require('socket.io-client');
const PeerSession = require('../app/src/peerSession');

const PORT = 3111;
const BASE = `http://localhost:${PORT}`;
const SERVER = path.join(__dirname, '..', 'app', 'src', 'server.js');
const client = fs.readFileSync(path.join(__dirname, '../public/js/client.js'), 'utf8');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function extractFunction(name) {
    const start = client.search(new RegExp(`^(async )?function ${name}\\(`, 'm'));
    assert.notEqual(start, -1, `${name} not found`);
    return client.slice(start, client.indexOf('\n}\n', start) + 3);
}

describe('signaling recovery: server', function () {
    this.timeout(30000);

    let serverProcess;
    let sockets = [];

    async function startServer() {
        serverProcess = spawn(process.execPath, [SERVER], {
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
            try {
                await fetch(`${BASE}/`, { redirect: 'manual' });
                return;
            } catch {
                await sleep(100);
            }
        }
        throw new Error('Server did not become ready in time');
    }

    async function stopServer(signal = 'SIGKILL') {
        const exited = new Promise((resolve) => serverProcess.once('exit', resolve));
        serverProcess.kill(signal);
        await exited;
    }

    // A page: the same key and identity at each connection
    function createPeer(name) {
        return { name, uuid: `uuid-${name}`, key: `${name}-`.padEnd(40, 'k'), events: [] };
    }

    async function connect(peer) {
        const socket = io(BASE, {
            transports: ['websocket'],
            reconnection: false,
            forceNew: true,
            auth: { sessionKey: peer.key },
        });
        sockets.push(socket);
        peer.socket = socket;
        peer.events = [];
        socket.onAny((event, data) => peer.events.push({ event, data }));
        await new Promise((resolve, reject) => socket.once('connect', resolve).once('connect_error', reject));
        return socket;
    }

    async function join(peer, channel) {
        if (!peer.socket?.connected) await connect(peer);
        peer.socket.emit('join', {
            channel,
            peer_uuid: peer.uuid,
            peer_name: peer.name,
            peer_info: {},
        });
        await sleep(300);
        return peer.events.find(({ event }) => event === 'serverInfo')?.data;
    }

    const received = (peer, event) => peer.events.filter((e) => e.event === event).map(({ data }) => data);

    before(startServer);

    afterEach(() => {
        sockets.forEach((socket) => socket.disconnect());
        sockets = [];
    });

    after(() => stopServer());

    it('gives the same peer id at each connection, also after a server restart, and never exposes the key', async () => {
        const peer = createPeer('ann');
        const { id } = await connect(peer);
        assert.match(id, /^[\w-]{20}$/);
        assert.equal(id.includes(peer.key), false);
        peer.socket.disconnect();

        await stopServer();
        await startServer();
        assert.equal((await connect(peer)).id, id);
        assert.notEqual((await connect(createPeer('bob'))).id, id);
    });

    it('ignores a missing or weak key', () => {
        for (const auth of [undefined, {}, { sessionKey: 'short' }, { sessionKey: ['a'.repeat(40)] }]) {
            assert.equal(PeerSession.getPeerId(auth), null);
        }
    });

    it('tells a lost connection from a peer that leaves', async () => {
        const [ann, bob] = [createPeer('ann'), createPeer('bob')];
        await join(ann, 'recovery-lost');
        await join(bob, 'recovery-lost');
        const { id } = bob.socket;

        bob.socket.io.engine.close();
        await sleep(200);
        assert.deepEqual(received(ann, 'removePeer'), [{ peer_id: id, connection_lost: true }]);

        await join(bob, 'recovery-lost');
        bob.socket.disconnect();
        await sleep(200);
        assert.deepEqual(received(ann, 'removePeer')[1], { peer_id: id, connection_lost: false });
        assert.equal(received(ann, 'addPeer').length, 2);
    });

    it('replaces the old connection of a peer that is back before it times out', async () => {
        const [ann, bob] = [createPeer('ann'), createPeer('bob')];
        await join(ann, 'recovery-replace');
        await join(bob, 'recovery-replace');
        const oldSocket = bob.socket;

        await connect(bob);
        assert.equal((await join(bob, 'recovery-replace')).peers_count, 2);
        assert.equal(oldSocket.connected, false);
        assert.deepEqual(received(ann, 'removePeer'), [{ peer_id: bob.socket.id, connection_lost: true }]);

        // The new connection is the one the messages are relayed to
        ann.socket.emit('relaySDP', { peer_id: bob.socket.id, session_description: { type: 'offer', sdp: 'x' } });
        await sleep(200);
        assert.equal(received(bob, 'sessionDescription').length, 1);
    });

    it('lets a member that lost the connection back into a room locked in the meantime, but nobody else', async () => {
        const room = 'recovery-locked';
        const [ann, bob, eve] = ['ann', 'bob', 'eve'].map(createPeer);
        assert.equal((await join(ann, room)).is_presenter, true);
        await join(bob, room);
        ann.socket.emit('roomAction', {
            room_id: room,
            peer_name: ann.name,
            peer_uuid: ann.uuid,
            action: 'lock',
            password: 'secret',
        });
        await sleep(200);

        bob.socket.io.engine.close();
        await sleep(200);
        assert.ok(await join(bob, room));
        assert.equal(await join(eve, room), undefined);
        assert.equal(received(eve, 'roomIsLocked').length, 1);

        // Leaving on purpose is not a lost connection
        bob.socket.disconnect();
        await sleep(200);
        assert.equal(await join(bob, room), undefined);
    });

    it('gives the presenter its role back, even with a new name', async () => {
        const room = 'recovery-presenter';
        const [ann, bob] = [createPeer('ann'), createPeer('bob')];
        await join(ann, room);
        await join(bob, room);
        ann.socket.io.engine.close();
        await sleep(200);
        ann.name = 'ann renamed';
        assert.equal((await join(ann, room)).is_presenter, true);
    });

    it('does not keep the media of an ejected peer that drops its connection', async () => {
        const room = 'recovery-kick';
        const [ann, bob] = [createPeer('ann'), createPeer('bob')];
        await join(ann, room);
        await join(bob, room);
        const { id } = bob.socket;
        ann.socket.emit('kickOut', { room_id: room, peer_id: id, peer_name: ann.name, peer_uuid: ann.uuid });
        await sleep(200);
        bob.socket.io.engine.close();
        await sleep(200);
        assert.deepEqual(received(ann, 'removePeer'), [{ peer_id: id, connection_lost: false }]);
    });

    it('does not make the peers drop each other during a graceful shutdown', async () => {
        const room = 'recovery-shutdown';
        const peers = ['ann', 'bob', 'cat'].map(createPeer);
        for (const peer of peers) await join(peer, room);
        await stopServer('SIGTERM');
        for (const peer of peers) {
            assert.equal(received(peer, 'removePeer').filter((data) => !data.connection_lost).length, 0);
        }
        await startServer();
    });
});

describe('signaling recovery: client', () => {
    const SDP = (certificate) => `v=0\r\na=fingerprint:sha-256 ${certificate}\r\n`;
    let clock;
    let context;
    let api;

    function createPc(connectionState = 'connected') {
        return {
            connectionState,
            signalingState: 'stable',
            remoteDescription: { sdp: SDP('AA') },
            createOffer: sinon.spy(async () => ({ type: 'offer', sdp: 'offer' })),
            createAnswer: sinon.spy(async () => ({ type: 'answer', sdp: 'answer' })),
            setLocalDescription: sinon.spy(async function ({ type }) {
                this.signalingState = type === 'offer' ? 'have-local-offer' : 'stable';
            }),
            setRemoteDescription: sinon.spy(async () => {}),
            close: sinon.spy(),
        };
    }

    const flush = async () => {
        for (let i = 0; i < 20; i++) await Promise.resolve();
    };

    beforeEach(() => {
        clock = sinon.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        context = vm.createContext({
            setTimeout,
            clearTimeout,
            Math,
            console: { log() {}, warn() {}, error() {} },
            RTCSessionDescription: function (description) {
                return description;
            },
            signalingSocket: {
                connected: true,
                active: true,
                connect: sinon.spy(),
                disconnect: sinon.spy(function () {
                    return this;
                }),
                emit: sinon.spy(),
                // The answer of the server to the check, an error when it times out
                timeout: () => ({ emit: (_event, _data, callback) => callback(context.checkError) }),
                io: { engine: { close: sinon.spy() } },
            },
            joinToChannel: sinon.spy(),
            handleAddPeer: sinon.spy(async () => {}),
            createPc,
        });
        const stubs = [
            'showDisconnectBanner',
            'showConnectionBanner',
            'checkRecording',
            'removeAllPeers',
            'syncPeerStatus',
            'msgerAddPeers',
            'wbUpdate',
            'updateConnectivityStatus',
            'userLog',
            'flushIceCandidates',
        ];
        vm.runInContext(
            `let myPeerId = 'm', isServerRestarting = false, isJoinRequested = true, isPeerReconnected = false;
            let isRejoining = false, rejoinAttempts = 0, signalingConnections = 1, peerIceServers = [];
            const ABSENT_PEER_TIMEOUT_MS = 120000, FAILED_PEER_TIMEOUT_MS = 15000;
            const REJOIN_MAX_ATTEMPTS = 10, ICE_RESTART_MAX_ATTEMPTS = 6;
            const SIGNALING_CHECK_TIMEOUT_MS = 3000;
            let isCheckingSignaling = false;
            const absentPeers = new Map(), iceRestarts = new Map();
            const conferenceProfile = {}, needToCreateOfferByPeer = {};
            const setOpusDtx = (sdp) => sdp;
            const peerConnections = { bob: createPc(), zoe: createPc() };
            const chatDataChannels = { bob: { readyState: 'open' }, zoe: { readyState: 'open' } };
            let allPeers = { bob: { peer_name: 'Bob' }, zoe: { peer_name: 'Zoe' } };
            const calls = {};
            const removed = [];
            function handleRemovePeer({ peer_id }) {
                removed.push(peer_id);
                forgetPeerRecovery(peer_id);
                delete peerConnections[peer_id];
                delete allPeers[peer_id];
            }
            ${stubs.map((name) => `function ${name}() { calls.${name} = (calls.${name} || 0) + 1; }`).join('\n')}
            // Resolves as the real one, which returns a promise
            flushIceCandidates = async () => {};
            ${[
                'sendToServer',
                'handleDisconnect',
                'handlePeerLeft',
                'handlePeersConnectionStatus',
                'handleIceState',
                'handleSessionDescription',
                'scheduleIceRestart',
                'checkSignaling',
                'reconnectSignalingNow',
                'handleNetworkChange',
                'clearIceRestart',
                'sendRtcOffer',
                'setAllPeers',
                'hasLivePeers',
                'canSignalPeer',
                'isPeerConnectionAlive',
                'isSameRemoteConnection',
                'setPeerAbsent',
                'expireAbsentPeers',
                'forgetPeerRecovery',
                'rollbackLocalOffer',
                'resumePeer',
                'recreatePeer',
                'retryRejoin',
            ]
                .map(extractFunction)
                .join('\n')}
            globalThis.api = {
                handleDisconnect, handlePeerLeft, handleIceState, handleSessionDescription, sendRtcOffer, sendToServer,
                expireAbsentPeers, resumePeer, retryRejoin, handleNetworkChange, peerConnections, chatDataChannels, absentPeers, removed, calls,
                peers: () => allPeers,
            };`,
            context
        );
        api = context.api;
    });

    afterEach(() => clock.restore());

    function goOffline() {
        context.signalingSocket.connected = false;
        api.handleDisconnect('transport close');
    }

    function goOnline() {
        context.signalingSocket.connected = true;
    }

    const sentOffers = () => context.signalingSocket.emit.args.filter(([event]) => event === 'relaySDP');

    it('keeps the peer connections and the recording when the signaling connection is lost', () => {
        for (const reason of ['transport close', 'ping timeout', 'transport error']) api.handleDisconnect(reason);
        assert.deepEqual(Object.keys(api.peerConnections), ['bob', 'zoe']);
        assert.equal(api.peerConnections.bob.close.callCount, 0);
        assert.equal(api.calls.removeAllPeers, undefined);
        assert.equal(api.calls.checkRecording, undefined);
        assert.equal(api.calls.showConnectionBanner, 3);
    });

    it('ends the call when I leave or the server closes my session', () => {
        api.handleDisconnect('io client disconnect');
        api.handleDisconnect('io server disconnect');
        assert.equal(api.calls.removeAllPeers, 2);
        assert.equal(context.signalingSocket.connect.callCount, 0);
    });

    it('does not queue messages while offline', async () => {
        goOffline();
        await api.sendToServer('peerStatus', {});
        assert.equal(context.signalingSocket.emit.callCount, 0);
    });

    it('does not start a negotiation while offline and rolls back the pending one', async () => {
        const { bob, zoe } = api.peerConnections;
        bob.signalingState = 'have-local-offer';
        goOffline();
        await api.sendRtcOffer('zoe');
        assert.equal(bob.setLocalDescription.firstCall.args[0].type, 'rollback');
        assert.equal(zoe.createOffer.callCount, 0);
    });

    it('resumes a surviving peer connection with one offer, sent by who joined again', async () => {
        const { bob, zoe } = api.peerConnections;
        goOffline();
        goOnline();
        const peers = { bob: { peer_name: 'Bobby' } };
        await api.resumePeer({ peer_id: 'bob', should_create_offer: true, peers });
        assert.equal(sentOffers().length, 1);
        assert.equal(bob.createOffer.firstCall.args[0].iceRestart, false);
        assert.equal(api.absentPeers.has('bob'), false);
        // zoe is not back yet, but its media is still shown
        assert.equal(api.peers().zoe.peer_name, 'Zoe');
        assert.equal(api.peers().bob.peer_name, 'Bobby');

        await api.resumePeer({ peer_id: 'zoe', should_create_offer: false, peers: { zoe: { peer_name: 'Zoe' } } });
        assert.equal(zoe.createOffer.callCount, 0);
    });

    it('removes the peers that do not come back, only once I am back', () => {
        goOffline();
        clock.tick(10 * 60 * 1000);
        assert.equal(api.removed.length, 0);
        goOnline();
        api.peerConnections.zoe.connectionState = 'failed';
        api.expireAbsentPeers();
        clock.tick(15000);
        assert.deepEqual([...api.removed], ['zoe']);
        clock.tick(105000);
        assert.deepEqual([...api.removed], ['zoe', 'bob']);
    });

    it('starts the wait again after another disconnection', () => {
        goOffline();
        goOnline();
        api.expireAbsentPeers();
        clock.tick(100000);
        goOffline();
        clock.tick(100000);
        assert.equal(api.removed.length, 0);
    });

    it('keeps who only lost the signaling connection, removes who left', () => {
        api.handlePeerLeft({ peer_id: 'bob', connection_lost: true });
        assert.equal(api.removed.length, 0);
        api.handlePeerLeft({ peer_id: 'zoe', connection_lost: false });
        assert.deepEqual([...api.removed], ['zoe']);
        // Its page was closed
        api.chatDataChannels.bob.readyState = 'closed';
        api.handlePeerLeft({ peer_id: 'bob', connection_lost: true });
        assert.deepEqual([...api.removed], ['zoe', 'bob']);
    });

    it('restarts ICE on a media failure, with a bounded number of attempts and without removing the peer', async () => {
        const { zoe } = api.peerConnections;
        zoe.connectionState = 'failed';
        api.handleIceState('zoe', 'failed');
        await clock.tickAsync(10 * 60 * 1000);
        assert.equal(zoe.createOffer.callCount, 6);
        assert.ok(zoe.createOffer.args.every(([options]) => options.iceRestart === true));
        assert.equal(api.removed.length, 0);

        api.handleIceState('zoe', 'connected');
        api.handleIceState('zoe', 'failed');
        await clock.tickAsync(2000);
        assert.equal(zoe.createOffer.callCount, 7);
    });

    it('does not restart ICE while offline, a media failure alone does not remove the peer', async () => {
        goOffline();
        api.peerConnections.zoe.connectionState = 'failed';
        api.handleIceState('zoe', 'failed');
        await clock.tickAsync(60000);
        assert.equal(api.peerConnections.zoe.createOffer.callCount, 0);
        assert.equal(api.removed.length, 0);
    });

    it('repairs a disconnected path before it fails, but not one that recovers by itself', async () => {
        const { bob, zoe } = api.peerConnections;
        for (const [peer_id, pc] of Object.entries({ bob, zoe })) {
            pc.connectionState = 'disconnected';
            api.handleIceState(peer_id, 'disconnected');
        }
        bob.connectionState = 'connected';
        api.handleIceState('bob', 'connected');
        await clock.tickAsync(1600);
        assert.equal(bob.createOffer.callCount, 0);
        assert.equal(zoe.createOffer.callCount, 1);
        assert.equal(context.signalingSocket.io.engine.close.callCount, 0);
    });

    it('drops a signaling connection that does not answer when the media path is lost', async () => {
        context.checkError = new Error('timeout');
        api.handleIceState('zoe', 'disconnected');
        await flush();
        assert.equal(context.signalingSocket.io.engine.close.callCount, 1);
    });

    it('looks for new media paths at once when the network changes', async () => {
        const { bob, zoe } = api.peerConnections;
        await api.handleNetworkChange();
        for (const pc of [bob, zoe]) {
            assert.equal(pc.createOffer.callCount, 1);
            assert.equal(pc.createOffer.firstCall.args[0].iceRestart, true);
        }
    });

    it('reconnects at once when the network changes while offline, then restarts ICE with the resumed peers', async () => {
        const { bob } = api.peerConnections;
        goOffline();
        await api.handleNetworkChange();
        assert.equal(context.signalingSocket.connect.callCount, 1);
        assert.equal(bob.createOffer.callCount, 0);
        goOnline();
        const peers = { bob: { peer_name: 'Bob' } };
        await api.resumePeer({ peer_id: 'bob', should_create_offer: true, peers });
        assert.equal(bob.createOffer.firstCall.args[0].iceRestart, true);
    });

    it('does not join again on a network change after I left or was ejected', async () => {
        goOffline();
        context.signalingSocket.active = false;
        await api.handleNetworkChange();
        assert.equal(context.signalingSocket.connect.callCount, 0);
    });

    it('recreates the peer connection when the peer comes back with a new one', async () => {
        const description = { type: 'answer', sdp: SDP('BB') };
        api.handleSessionDescription({ peer_id: 'bob', session_description: description });
        await flush();
        assert.deepEqual([...api.removed], ['bob']);
        const [config] = context.handleAddPeer.firstCall.args;
        assert.equal(config.should_create_offer, true);
        assert.equal(config.peers.bob.peer_name, 'Bob');
    });

    it('resolves an offer collision on one side only', () => {
        const offer = { type: 'offer', sdp: SDP('AA') };
        // My id is 'm': I win against bob and give way to zoe
        for (const peer_id of ['bob', 'zoe']) {
            api.peerConnections[peer_id].signalingState = 'have-local-offer';
            api.handleSessionDescription({ peer_id, session_description: offer });
        }
        assert.equal(api.peerConnections.bob.setRemoteDescription.callCount, 0);
        assert.equal(api.peerConnections.zoe.setRemoteDescription.callCount, 1);
    });

    it('accepts an offer received right after the answer to mine', () => {
        const { bob } = api.peerConnections;
        bob.signalingState = 'have-local-offer';
        api.handleSessionDescription({ peer_id: 'bob', session_description: { type: 'answer', sdp: SDP('AA') } });
        api.handleSessionDescription({ peer_id: 'bob', session_description: { type: 'offer', sdp: SDP('AA') } });
        assert.equal(bob.setRemoteDescription.callCount, 2);
    });

    it('retries a refused rejoin while the call is running, then gives up', () => {
        assert.equal(api.retryRejoin(), false);
        goOffline();
        goOnline();
        for (let i = 0; i < 10; i++) {
            assert.equal(api.retryRejoin(), true);
            clock.tick(10000);
        }
        assert.equal(context.joinToChannel.callCount, 10);
        assert.equal(api.retryRejoin(), false);
    });
});
