'use strict';

// npx mocha tests/test-joinRoute.js
//
// GET /join without a query string must answer instead of leaving the request open.

require('should');

const net = require('net');
const path = require('path');
const { spawn } = require('child_process');

const PORT = 3089;
const BASE = `http://localhost:${PORT}`;
const SERVER = path.join(__dirname, '..', 'app', 'src', 'server.js');

let serverProcess;

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// Fail early if another process already listens on the port, so the tests cannot pass against it
function assertPortFree(port) {
    return new Promise((resolve, reject) => {
        const probe = net.createServer();
        probe.once('error', () => reject(new Error(`Port ${port} is already in use`)));
        probe.listen(port, () => probe.close(resolve));
    });
}

async function waitForServer(timeoutMs) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        try {
            await fetch(`${BASE}/`, { redirect: 'manual' });
            return;
        } catch (err) {
            await sleep(200);
        }
    }
    throw new Error('Server did not become ready in time');
}

describe('test-joinRoute', function () {
    this.timeout(30000);

    before(async () => {
        await assertPortFree(PORT);
        serverProcess = spawn(process.execPath, [SERVER], {
            env: {
                ...process.env,
                PORT: String(PORT),
                JWT_KEY: 'test-jwt-key-0123456789-abcdefghijklmnop',
                NGROK_ENABLED: 'false',
                SENTRY_ENABLED: 'false',
                IP_LOOKUP_ENABLED: 'false',
                OIDC_ENABLED: 'false',
            },
            stdio: ['ignore', 'ignore', 'ignore'],
        });
        await waitForServer(20000);
    });

    after(() => {
        if (serverProcess) serverProcess.kill('SIGKILL');
    });

    for (const url of ['/join', '/join/']) {
        it(`redirects ${url} without a room to the home page`, async () => {
            const res = await fetch(`${BASE}${url}`, { redirect: 'manual', signal: AbortSignal.timeout(3000) });
            res.status.should.equal(302);
            res.headers.get('location').should.equal('/');
        });
    }
});
