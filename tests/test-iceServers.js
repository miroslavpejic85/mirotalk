'use strict';

require('should');
const crypto = require('crypto');
const { getIceServers } = require('../app/src/iceServers');

describe('test-iceServers', () => {
    const stun = { enabled: true, url: 'stun:x' };
    const turn = { enabled: true, url: 'turn:x', username: 'user', credential: 'pass' };

    it('gives the fixed TURN credentials without a secret', () => {
        const expected = [{ urls: 'stun:x' }, { urls: 'turn:x', username: 'user', credential: 'pass' }];
        getIceServers({ stun, turn }).should.deepEqual(expected);
        getIceServers({ stun, turn: { ...turn, secret: '' } }).should.deepEqual(expected);
    });

    it('gives temporary TURN credentials with a secret, never the fixed ones or the secret', () => {
        const [, server] = getIceServers({ stun, turn: { ...turn, secret: 'shared' } });
        Object.keys(server).should.deepEqual(['urls', 'username', 'credential']);
        Number(server.username).should.be.above(Date.now() / 1000);
        server.credential.should.equal(crypto.createHmac('sha1', 'shared').update(server.username).digest('base64'));
    });

    it('needs only the secret, not username and credential', () => {
        getIceServers({ stun, turn: { enabled: true, url: 'turn:x', secret: 'shared' } }).should.have.length(2);
    });

    it('skips TURN when disabled or without credentials', () => {
        getIceServers({ stun, turn: { ...turn, secret: 'shared', enabled: false } }).should.deepEqual([
            { urls: 'stun:x' },
        ]);
        getIceServers({ stun, turn: { enabled: true, url: 'turn:x' } }).should.deepEqual([{ urls: 'stun:x' }]);
    });
});
