'use strict';

// npx mocha tests/test-oidcAuthRequired.js
//
// With OIDC_AUTH_REQUIRED every route needs the login, but the OIDC middleware covers only Express:
// the Socket.IO join of a room, already open or not, needs the user token issued to the OIDC session.

const assert = require('assert/strict');
const path = require('path');
const jwt = require('jsonwebtoken');
const { spawn } = require('child_process');
const { io } = require('socket.io-client');
const { getJwtKeys } = require('../app/src/jwtSecret');

const PORT = 3098;
const BASE = `http://localhost:${PORT}`;
const SERVER = path.join(__dirname, '..', 'app', 'src', 'server.js');
const JWT_KEY = 'test-jwt-key-0123456789-abcdefghijklmnop';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('test-oidcAuthRequired', function () {
    this.timeout(40000);

    const keys = getJwtKeys(JWT_KEY);
    const userToken = (roomId, { key = keys.oidcUser, expiresIn = '2m' } = {}) =>
        jwt.sign({ scope: 'oidc-user', roomId, user: { sub: 'auth0|1' } }, key, { expiresIn });
    const createToken = (roomId) => jwt.sign({ scope: 'create-room', roomId }, keys.createRoom, { expiresIn: '2m' });

    let serverProcess;
    let sockets = [];

    async function connect(auth) {
        const socket = io(BASE, { transports: ['websocket'], reconnection: false, forceNew: true, auth });
        sockets.push(socket);
        await new Promise((resolve, reject) => socket.once('connect', resolve).once('connect_error', reject));
        return socket;
    }

    function waitFor(socket, events, predicate = () => true) {
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error(`timeout waiting for ${events}`)), 4000);
            for (const event of events) {
                socket.on(event, (data) => {
                    if (!predicate(data)) return;
                    clearTimeout(timer);
                    resolve({ event, data });
                });
            }
        });
    }

    async function join(socket, channel, name, extra = {}) {
        const result = waitFor(
            socket,
            ['serverInfo', 'unauthorized', 'lobby'],
            (data) => !data?.action || data.action === 'waiting'
        );
        socket.emit('join', { channel, peer_uuid: `${name}-uuid`, peer_name: name, peer_info: {}, ...extra });
        return result;
    }

    async function openRoom(channel) {
        const host = await connect();
        const { event } = await join(host, channel, 'host', {
            create_room_token: createToken(channel),
            oidc_user_token: userToken(channel),
        });
        assert.equal(event, 'serverInfo');
        return host;
    }

    before(async () => {
        serverProcess = spawn(process.execPath, [SERVER], {
            env: {
                ...process.env,
                PORT: String(PORT),
                HOST_PROTECTED: 'false',
                HOST_USER_AUTH: 'false',
                JWT_KEY,
                NGROK_ENABLED: 'false',
                SENTRY_ENABLED: 'false',
                IP_LOOKUP_ENABLED: 'false',
                LOBBY_ENABLED: 'false',
                BREAKOUT_ROOMS_ENABLED: 'true',
                OIDC_ENABLED: 'true',
                OIDC_AUTH_REQUIRED: 'true',
                OIDC_ISSUER_BASE_URL: 'http://127.0.0.1:9',
                OIDC_CLIENT_ID: 'test-client',
                OIDC_CLIENT_SECRET: 'test-secret',
                OIDC_BASE_URL: BASE,
                SESSION_SECRET: 'test-oidc-secret-0123456789-abcdefghijklmnop',
            },
            stdio: ['ignore', 'ignore', 'ignore'],
        });
        for (let i = 0; i < 100; i++) {
            try {
                await fetch(`${BASE}/join/ping`, { redirect: 'manual' });
                return;
            } catch {
                await sleep(200);
            }
        }
        throw new Error('Server did not become ready in time');
    });

    afterEach(() => {
        sockets.forEach((socket) => socket.close());
        sockets = [];
    });

    after(() => serverProcess?.kill('SIGKILL'));

    it('refuses to join an open room without a valid login, telling nothing to the room', async () => {
        const room = 'required-anonymous';
        const host = await openRoom(room);
        let joined = false;
        host.on('addPeer', () => (joined = true));

        for (const oidc_user_token of [
            undefined,
            userToken('another-room'),
            userToken(room, { key: keys.createRoom }),
            userToken(room, { expiresIn: '-10s' }),
        ]) {
            const { event, data } = await join(await connect(), room, 'guest', { oidc_user_token });
            assert.equal(event, 'unauthorized');
            assert.deepEqual(data, { oidc: true });
        }
        await sleep(200);
        assert.equal(joined, false);
    });

    it('does not accept a create-room token or a peer_token in place of the login', async () => {
        const room = 'required-tokens';
        const create = await join(await connect(), room, 'guest', { create_room_token: createToken(room) });
        assert.deepEqual(create.data, { oidc: true });
        const peer = await join(await connect(), room, 'guest', { peer_token: 'any' });
        assert.deepEqual(peer.data, { oidc: true });
    });

    it('admits a logged-in user to an open room', async () => {
        const room = 'required-user';
        await openRoom(room);
        const { event, data } = await join(await connect(), room, 'guest', { oidc_user_token: userToken(room) });
        assert.equal(event, 'serverInfo');
        assert.equal(data.is_presenter, false);
    });

    it('tells the names in use only to a logged-in user or a room member', async () => {
        const room = 'required-names';
        const host = await openRoom(room);
        const isInUse = (socket, peer_name, extra) =>
            socket.timeout(3000).emitWithAck('data', { room_id: room, peer_name, method: 'checkPeerName', ...extra });
        const guest = await connect();
        assert.equal(await isInUse(guest, 'host'), false);
        assert.equal(await isInUse(guest, 'host', { oidc_user_token: userToken(room) }), true);
        assert.equal(await isInUse(host, 'host'), true);
    });

    it('lets a member that lost the connection come back without asking the login again', async () => {
        const room = 'required-return';
        const auth = { sessionKey: 'returning-'.padEnd(40, 'k') };
        await openRoom(room);
        const member = await connect(auth);
        await join(member, room, 'guest', { oidc_user_token: userToken(room) });
        member.io.engine.close();
        await sleep(300);
        assert.equal((await join(await connect(auth), room, 'guest')).event, 'serverInfo');
    });

    it('admits a member moved by a breakout ticket, but not who reuses it', async () => {
        const room = 'required-breakout';
        const host = await openRoom(room);
        const guest = await connect();
        await join(guest, room, 'guest', { oidc_user_token: userToken(room) });
        const ticket = waitFor(guest, ['breakout'], (data) => data?.action === 'ticket');
        host.emit('breakout', {
            room_id: room,
            peer_name: 'host',
            peer_uuid: 'host-uuid',
            action: 'open',
            rooms: ['A', 'B'],
            count: 2,
            assignments: {},
        });
        const { token } = (await ticket).data;
        guest.close();
        await sleep(200);
        assert.equal((await join(await connect(), room, 'guest', { breakout_token: token })).event, 'serverInfo');
        // Bound to the member it was issued to
        assert.equal((await join(await connect(), room, 'other', { breakout_token: token })).event, 'unauthorized');
    });

    it('admits a guest from the lobby also when its token expired while waiting', async () => {
        const room = 'required-lobby';
        const host = await openRoom(room);
        const identity = { room_id: room, peer_name: 'host', peer_uuid: 'host-uuid' };
        host.emit('roomAction', { ...identity, peer_id: host.id, action: 'lobbyOn' });
        await sleep(200);

        const guest = await connect();
        const oidc_user_token = userToken(room, { expiresIn: '2s' });
        assert.equal((await join(guest, room, 'guest', { oidc_user_token })).event, 'lobby');
        await sleep(2200);
        const admitted = waitFor(guest, ['serverInfo', 'unauthorized']);
        host.emit('lobby', { ...identity, action: 'accept', peer_id: guest.id });
        assert.equal((await admitted).event, 'serverInfo');
    });
});
