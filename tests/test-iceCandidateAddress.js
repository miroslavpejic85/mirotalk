'use strict';

// npx mocha tests/test-iceCandidateAddress.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const client = fs.readFileSync(path.join(__dirname, '../public/js/client.js'), 'utf8');

function extractFunction(name) {
    const start = client.search(new RegExp(`^(async )?function ${name}\\(`, 'm'));
    assert.notEqual(start, -1, `${name} not found`);
    const end = client.indexOf('\n}\n', start);
    return client.slice(start, end + 3);
}

describe('Connectivity IP from ICE candidates', () => {
    let parseIceCandidate;
    let getIceCandidateDisplayAddress;

    before(() => {
        const context = vm.createContext({});
        vm.runInContext(extractFunction('parseIceCandidate'), context);
        vm.runInContext(extractFunction('getIceCandidateDisplayAddress'), context);
        parseIceCandidate = context.parseIceCandidate;
        getIceCandidateDisplayAddress = context.getIceCandidateDisplayAddress;
    });

    const display = (candidate) => {
        const result = getIceCandidateDisplayAddress(parseIceCandidate({ candidate }));
        return result ? { address: result.address, priority: result.priority } : null;
    };

    const srflx4 = 'candidate:2 1 udp 1677729535 203.0.113.5 54321 typ srflx raddr 0.0.0.0 rport 0';
    const relay4 = 'candidate:3 1 udp 41885439 198.51.100.7 61000 typ relay raddr 203.0.113.6 rport 54321 generation 0';
    const host4 = 'candidate:1 1 udp 2122260223 192.168.1.10 50000 typ host';
    const srflx6 = 'candidate:4 1 udp 1677729535 2001:db8::1 54321 typ srflx raddr :: rport 0';
    const host6 = 'candidate:5 1 udp 2122260223 2001:db8::3 50000 typ host';

    it('uses the client public IP (raddr) for relay candidates, not the TURN server address', () => {
        assert.equal(display(relay4).address, '203.0.113.6');
    });

    it('ranks srflx above relay above host', () => {
        assert.equal(display(srflx4).address, '203.0.113.5');
        assert.equal(display(host4).address, '192.168.1.10');
        assert.ok(display(srflx4).priority > display(relay4).priority);
        assert.ok(display(relay4).priority > display(host4).priority);
        assert.ok(display(srflx6).priority > display(host6).priority);
    });

    it('always prefers IPv4 over IPv6', () => {
        assert.ok(display(host4).priority > display(srflx6).priority);
        assert.ok(display(relay4).priority > display(srflx6).priority);
    });

    it('supports IPv6 addresses', () => {
        assert.equal(display(srflx6).address, '2001:db8::1');
        assert.equal(getIceCandidateDisplayAddress({ type: 'host', address: '[2001:db8::2]' }).address, '2001:db8::2');
        assert.equal(getIceCandidateDisplayAddress({ type: 'relay', address: 'x', relatedAddress: '[::]' }), null);
    });

    it('ignores mDNS and redacted addresses', () => {
        assert.equal(display('candidate:1 1 udp 2122260223 0f1e2d3c-aaaa-bbbb.local 50000 typ host'), null);
        assert.equal(display('candidate:3 1 udp 41885439 198.51.100.7 61000 typ relay raddr 0.0.0.0 rport 0'), null);
    });

    it('prefers RTCIceCandidate fields when available', () => {
        const info = parseIceCandidate({
            candidate: 'candidate:3 1 udp 41885439 198.51.100.7 61000 typ relay raddr 10.0.0.2 rport 1',
            type: 'relay',
            address: '198.51.100.7',
            relatedAddress: '203.0.113.9',
        });
        assert.equal(info.type, 'relay');
        assert.equal(getIceCandidateDisplayAddress(info).address, '203.0.113.9');
    });
});

describe('Connectivity path in use', () => {
    let getSelectedCandidatePair;
    let getIcePathType;

    before(() => {
        const context = vm.createContext({});
        vm.runInContext(extractFunction('getSelectedCandidatePair'), context);
        vm.runInContext(extractFunction('getIcePathType'), context);
        getSelectedCandidatePair = context.getSelectedCandidatePair;
        getIcePathType = context.getIcePathType;
    });

    const report = (entries) => new Map(entries.map((entry) => [entry.id, entry]));
    const candidates = [
        { id: 'L1', type: 'local-candidate', candidateType: 'host' },
        { id: 'L2', type: 'local-candidate', candidateType: 'relay' },
        { id: 'R1', type: 'remote-candidate', candidateType: 'host' },
    ];

    it('uses the transport selected pair, not just any gathered candidate', () => {
        const stats = report([
            ...candidates,
            { id: 'P1', type: 'candidate-pair', localCandidateId: 'L1', remoteCandidateId: 'R1', state: 'succeeded' },
            { id: 'P2', type: 'candidate-pair', localCandidateId: 'L2', remoteCandidateId: 'R1', state: 'succeeded' },
            { id: 'T1', type: 'transport', selectedCandidatePairId: 'P1' },
        ]);
        const pair = getSelectedCandidatePair(stats);
        assert.equal(pair.local.id, 'L1');
        assert.equal(getIcePathType(pair.local, pair.remote), 'host');
    });

    it('falls back to the selected/nominated pair without transport stats (Firefox)', () => {
        const stats = report([
            ...candidates,
            { id: 'P2', type: 'candidate-pair', localCandidateId: 'L2', remoteCandidateId: 'R1', selected: true },
        ]);
        const pair = getSelectedCandidatePair(stats);
        assert.equal(getIcePathType(pair.local, pair.remote), 'relay');
        assert.equal(getSelectedCandidatePair(report(candidates)), null);
    });

    it('classifies host, STUN and TURN routes', () => {
        const path = (local, remote) => getIcePathType({ candidateType: local }, { candidateType: remote });
        assert.equal(path('host', 'host'), 'host');
        assert.equal(path('host', 'prflx'), 'host');
        assert.equal(path('srflx', 'host'), 'srflx');
        assert.equal(path('prflx', 'srflx'), 'srflx');
        assert.equal(path('host', 'relay'), 'relay');
        assert.equal(path('relay', 'srflx'), 'relay');
    });
});
