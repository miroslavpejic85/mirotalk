'use strict';

// npx mocha tests/test-hostSession.js

const assert = require('assert/strict');
const sinon = require('sinon');
const Host = require('../app/src/host');

describe('Host login sessions', () => {
    function login(host, { secure = false, cookie } = {}) {
        const sent = {};
        host.login(
            { secure, headers: { cookie } },
            { cookie: (name, value, options) => Object.assign(sent, { name, value, options }) }
        );
        return { ...sent, request: { headers: { cookie: `theme=dark; ${sent.name}=${sent.value}; lang=en` } } };
    }

    it('recognizes only the browser that logged in', () => {
        const host = new Host();
        const { request, name } = login(host);

        assert.equal(host.isLoggedIn(request), true);
        for (const cookie of [undefined, '', `${name}=`, `${name}=guess`, 'theme=dark']) {
            assert.equal(host.isLoggedIn({ headers: { cookie } }), false, String(cookie));
        }
    });

    it('sends a cookie not readable by scripts or other sites, and never stores its value', () => {
        const host = new Host();
        const { value, options } = login(host, { secure: true });

        assert.deepEqual(options, { httpOnly: true, sameSite: 'lax', secure: true, path: '/' });
        assert.equal(host.sessions.has(value), false);
        assert.equal(login(host).options.secure, false, 'still works over plain HTTP');
    });

    it('logs out one browser without touching the others', () => {
        const host = new Host();
        const first = login(host).request;
        const second = login(host).request;

        assert.equal(host.logout({ headers: {} }), false);
        assert.equal(host.logout(first), true);
        assert.equal(host.isLoggedIn(first), false);
        assert.equal(host.isLoggedIn(second), true);
    });

    it('replaces the previous session of the same browser on a new login', () => {
        const host = new Host();
        const { request } = login(host);
        const again = login(host, { cookie: request.headers.cookie }).request;

        assert.equal(host.isLoggedIn(request), false);
        assert.equal(host.isLoggedIn(again), true);
    });

    it('expires after 24 hours', () => {
        const clock = sinon.useFakeTimers({ now: Date.now(), toFake: ['Date'] });
        try {
            const host = new Host();
            const { request } = login(host);
            clock.tick(24 * 60 * 60 * 1000 - 1);
            assert.equal(host.isLoggedIn(request), true);
            clock.tick(1);
            assert.equal(host.isLoggedIn(request), false);
            assert.equal(host.hasSessions(), false);
        } finally {
            clock.restore();
        }
    });
});
