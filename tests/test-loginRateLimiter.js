'use strict';

require('should');

const express = require('express');
const proxyquire = require('proxyquire').noCallThru();

const MAX_ATTEMPTS = 3;

describe('test-loginRateLimiter', () => {
    let server;

    beforeEach((done) => {
        const { loginLimiter } = proxyquire('../app/src/middleware/rateLimiter', {
            '../config': { host: { maxLoginAttempts: MAX_ATTEMPTS, minLoginBlockTime: 15 } },
        });

        const app = express();
        app.set('trust proxy', 1);
        app.use(express.json());
        app.post('/login', loginLimiter, (req, res) => res.sendStatus(req.body.password === 'correct' ? 200 : 401));
        server = app.listen(0, '127.0.0.1', done);
    });

    afterEach((done) => {
        server.close(done);
        server.closeAllConnections();
    });

    async function login(ip, username, password = 'wrong') {
        const response = await fetch(`http://127.0.0.1:${server.address().port}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
            body: JSON.stringify({ username, password }),
        });
        await response.text();
        return response.status;
    }

    it('does not count successful logins, so users behind the same IP do not block each other', async () => {
        for (let i = 0; i < MAX_ATTEMPTS * 2; i++) {
            (await login('1.2.3.4', `user${i}`, 'correct')).should.equal(200);
        }
    });

    it('blocks an IP after too many failed logins, whatever the username, without locking the account for others', async () => {
        for (let i = 0; i < MAX_ATTEMPTS; i++) (await login('1.2.3.4', `user${i}`)).should.equal(401);
        (await login('1.2.3.4', 'admin', 'correct')).should.equal(429);
        (await login('5.6.7.8', 'admin', 'correct')).should.equal(200);
    });

    it('does not give the failed attempts back after a successful login', async () => {
        for (let i = 0; i < MAX_ATTEMPTS - 1; i++) (await login('1.2.3.4', 'admin')).should.equal(401);
        (await login('1.2.3.4', 'alice', 'correct')).should.equal(200);
        (await login('1.2.3.4', 'admin')).should.equal(401);
        (await login('1.2.3.4', 'admin')).should.equal(429);
    });
});
