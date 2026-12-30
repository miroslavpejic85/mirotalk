'use strict';

require('should');

const { resolveTrustProxy, getForwardedIp } = require('../app/src/clientIp');

describe('test-clientIp', () => {
    const forged = { 'x-forwarded-for': '127.0.0.1, 203.0.113.7' };

    it('ignores X-Forwarded-For without a trusted proxy', () => {
        (getForwardedIp(forged, false) === null).should.be.true();
    });

    it('never returns an address the client put in the header itself', () => {
        getForwardedIp(forged, 1).should.equal('203.0.113.7');
        getForwardedIp({ 'x-forwarded-for': '127.0.0.1, 203.0.113.7, 198.51.100.2' }, 2).should.equal('203.0.113.7');
    });

    it('uses the leftmost entry when the header is shorter than the proxy chain', () => {
        getForwardedIp({ 'x-forwarded-for': '203.0.113.7' }, 2).should.equal('203.0.113.7');
    });

    it('falls back to the socket address when the header is missing or empty', () => {
        (getForwardedIp({}, 1) === null).should.be.true();
        (getForwardedIp({ 'x-forwarded-for': ' ' }, 1) === null).should.be.true();
    });

    it('resolves TRUST_PROXY to false or a hop count', () => {
        resolveTrustProxy({ server: { trustProxy: false } }, {}).should.be.false();
        resolveTrustProxy({ server: { trustProxy: 2 } }, {}).should.equal(2);
        resolveTrustProxy({ server: { trustProxy: -1 } }, {}).should.be.false();
    });

    it('counts TRUST_PROXY=true as one proxy, never using the entries added by the client', () => {
        const trustProxy = resolveTrustProxy({ server: { trustProxy: true } }, { TRUST_PROXY: 'true' });
        trustProxy.should.equal(1);
        getForwardedIp(forged, trustProxy).should.equal('203.0.113.7');
    });

    it('supports the hop count with an older config.js, without overriding an explicit false', () => {
        resolveTrustProxy({ server: { trustProxy: false } }, { TRUST_PROXY: '1' }).should.equal(1);
        resolveTrustProxy({ server: { trustProxy: false } }, { TRUST_PROXY: 'true' }).should.be.false();
    });
});
