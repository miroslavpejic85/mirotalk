'use strict';

// npx mocha tests/test-hostProtectedMultiRoom.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Host = require('../app/src/host');

const serverSource = fs.readFileSync(path.join(__dirname, '..', 'app', 'src', 'server.js'), 'utf8');
const slice = (from, to) => serverSource.slice(serverSource.indexOf(from), serverSource.indexOf(to));

const loginSource = slice("app.post('/login',", '// UI buttons configuration');
const joinSource = slice('// Handle Direct join room with params', '// Not specified correctly the room id');
const policySource = slice('function isAllowedRoomAccess(', 'function getIP(req)');
const hostAuthSource = slice('// Global flag: true while', 'function removeHostLogin(');

describe('HOST_PROTECTED with several meetings in parallel', () => {
    function setup() {
        const routes = {};
        const hostCfg = { protected: true, user_auth: false, authenticated: false };
        const authHost = new Host();
        const peers = {};
        const context = vm.createContext({
            app: {
                get: (route, ...fns) => (routes[`GET ${route}`] = fns[fns.length - 1]),
                post: (route, ...fns) => (routes[`POST ${route}`] = fns[fns.length - 1]),
            },
            loginLimiter: (req, res, next) => next(),
            hostCfg,
            authHost,
            peers,
            OIDC: { enabled: false },
            RoomBreakouts: { isSessionRoom: () => false },
            log: { debug() {}, info() {}, warn() {}, error() {} },
            checkXSS: (d) => d,
            getIP: (req) => req.ip,
            Validate: { isValidPassword: () => true, isValidRoomName: () => true },
            getAuthPeer: (u, p) => (p === 'pw' ? { username: u, displayname: u, allowed_rooms: ['*'] } : null),
            encodeToken: () => 'token',
            roomPresenters: [],
            htmlInjector: { injectHtml: (view, res) => (res.view = view) },
            views: { client: 'client', login: 'login', landing: 'landing', waitingRoom: 'waitingRoom' },
        });
        vm.runInContext(`${hostAuthSource}\n${policySource}\n${loginSource}\n${joinSource}`, context);
        return { routes, peers };
    }

    // Browsers behind the same IP address, each one with its own cookies
    const browser = () => ({ ip: '10.0.0.1', headers: {}, oidc: { isAuthenticated: () => false } });

    const res = (client) => ({
        cookie(name, value) {
            client.headers.cookie = `${name}=${value}`;
        },
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
        redirect(url) {
            this.redirectUrl = url;
        },
    });

    const join = async (routes, client, room) => {
        const out = res(client);
        await routes['GET /join/']({ ...client, query: { room } }, out);
        return out;
    };

    async function loginAndJoin(routes, client, room) {
        const login = res(client);
        await routes['POST /login']({ ...client, body: { username: 'host', password: 'pw' } }, login);
        assert.equal(login.statusCode, 200);
        // login.js redirect from the waiting room: /join/?room=<room> (no token in the URL)
        return join(routes, client, room);
    }

    it('lets a second host log in and start a meeting while another one is running', async () => {
        const { routes, peers } = setup();

        assert.equal((await loginAndJoin(routes, browser(), 'roomA')).view, 'client');
        peers.roomA = { 'socket-a': {} };

        const second = await loginAndJoin(routes, browser(), 'roomB');
        assert.equal(second.statusCode, undefined);
        assert.equal(second.view, 'client');
    });

    it('still keeps a guest out of a meeting that has not started, also with the IP of a host', async () => {
        const { routes, peers } = setup();
        await loginAndJoin(routes, browser(), 'roomA');
        peers.roomA = { 'socket-a': {} };

        const guest = browser();
        assert.equal((await join(routes, guest, 'roomB')).statusCode, 401);

        const waiting = res(guest);
        await routes['GET /join/:roomId']({ ...guest, params: { roomId: 'roomB' } }, waiting);
        assert.equal(waiting.view, 'waitingRoom');
    });

    it('lets a guest join a running meeting after the host logged out', async () => {
        const { routes, peers } = setup();
        peers.roomA = { 'socket-a': {} };

        assert.equal((await join(routes, browser(), 'roomA')).view, 'client');
    });
});
