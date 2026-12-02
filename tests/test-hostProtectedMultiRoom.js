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
const hostAuthSource = slice('// Global flag: true while', 'function removeIP(');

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
        return { routes, authHost, peers };
    }

    const res = () => ({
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

    const join = async (routes, ip, room) => {
        const out = res();
        await routes['GET /join/']({ ip, query: { room }, oidc: { isAuthenticated: () => false } }, out);
        return out;
    };

    async function loginAndJoin(routes, ip, room) {
        const login = res();
        await routes['POST /login']({ ip, body: { username: ip, password: 'pw' } }, login);
        assert.equal(login.statusCode, 200);
        // login.js redirect from the waiting room: /join/?room=<room> (no token in the URL)
        return join(routes, ip, room);
    }

    it('lets a second host log in and start a meeting while another one is running', async () => {
        const { routes, authHost, peers } = setup();

        assert.equal((await loginAndJoin(routes, '10.0.0.1', 'roomA')).view, 'client');
        peers.roomA = { 'socket-a': {} };

        const second = await loginAndJoin(routes, '10.0.0.2', 'roomB');
        assert.equal(second.statusCode, undefined);
        assert.equal(second.view, 'client');
        assert.equal(authHost.isAuthorizedIP('10.0.0.2'), true);
    });

    it('still keeps a guest out of a meeting that has not started', async () => {
        const { routes, peers } = setup();
        await loginAndJoin(routes, '10.0.0.1', 'roomA');
        peers.roomA = { 'socket-a': {} };

        assert.equal((await join(routes, '10.0.0.9', 'roomB')).statusCode, 401);

        const waiting = res();
        await routes['GET /join/:roomId']({ ip: '10.0.0.9', params: { roomId: 'roomB' } }, waiting);
        assert.equal(waiting.view, 'waitingRoom');
    });
});
