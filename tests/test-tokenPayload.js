'use strict';

// npx mocha tests/test-tokenPayload.js

require('should');

const { encryptPayload, decryptPayload } = require('../app/src/tokenPayload');
const { getJwtKeys } = require('../app/src/jwtSecret');
const TokenManager = require('../app/src/tokenManager');

describe('test-tokenPayload', () => {
    const keys = getJwtKeys('test-jwt-secret-0123456789-abcdefghijkl');
    const key = keys.encrypt;
    const payload = JSON.stringify({ username: 'user', password: 'pass', presenter: 'true' });

    it('round-trips the payload', () => {
        decryptPayload(encryptPayload(payload, key), key).should.equal(payload);
    });

    it('uses a fresh IV per call', () => {
        encryptPayload(payload, key).should.not.equal(encryptPayload(payload, key));
    });

    it('rejects a payload encrypted with another key', () => {
        (() => decryptPayload(encryptPayload(payload, keys.mattermost), key)).should.throw();
    });

    it('rejects a tampered payload', () => {
        const buf = Buffer.from(encryptPayload(payload, key), 'base64url');
        buf[buf.length - 1] ^= 0x01;
        (() => decryptPayload(buf.toString('base64url'), key)).should.throw();
    });

    it('rejects a truncated payload', () => {
        (() => decryptPayload('abc', key)).should.throw();
    });

    it('TokenManager round-trips encrypted payloads and rejects a wrong encryption key', () => {
        const tm = new TokenManager(keys.sign, '1h', keys.mattermost);
        const data = { userId: 'u1', roomId: 'r1' };
        const token = tm.create(data, true);
        tm.decodePayload(token).should.eql(data);
        tm.validate(data, token, true).should.be.true();

        const other = new TokenManager(keys.sign, '1h', keys.encrypt);
        (other.decodePayload(token) === null).should.be.true();
    });
});
