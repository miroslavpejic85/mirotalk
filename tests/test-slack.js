'use strict';

// npx mocha tests/test-slack.js
//
// POST /slack verifies the signature over the raw body, and must not crash on hostile payloads.

require('should');

const net = require('net');
const path = require('path');
const { createHmac } = require('crypto');
const { spawn } = require('child_process');

const PORT = 3129;
const BASE = `http://localhost:${PORT}`;
const SERVER = path.join(__dirname, '..', 'app', 'src', 'server.js');
const SECRET = 'test-slack-signing-secret';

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

function postSlack(body, { signedBody = body, contentType = 'application/x-www-form-urlencoded' } = {}) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = 'v0=' + createHmac('sha256', SECRET).update(`v0:${timestamp}:${signedBody}`).digest('hex');
    return fetch(`${BASE}/slack`, {
        method: 'POST',
        headers: {
            'Content-Type': contentType,
            'X-Slack-Request-Timestamp': timestamp,
            'X-Slack-Signature': signature,
        },
        body,
        signal: AbortSignal.timeout(5000),
    });
}

describe('test-slack', function () {
    this.timeout(30000);

    before(async () => {
        await assertPortFree(PORT);
        serverProcess = spawn(process.execPath, [SERVER], {
            env: {
                ...process.env,
                PORT: String(PORT),
                JWT_KEY: 'test-jwt-key-0123456789-abcdefghijklmnop',
                SLACK_ENABLED: 'true',
                SLACK_SIGNING_SECRET: SECRET,
                API_DISABLED: '[]',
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

    it('returns a meeting URL for a correctly signed request', async () => {
        const res = await postSlack('command=%2Fp2p&text=hello+world&user_name=mi%2Aro');
        res.status.should.equal(200);
        (await res.text()).should.match(/^http:\/\/localhost:\d+\/join\/[\w-]+$/);
    });

    it('rejects a body that does not match the signature', async () => {
        const res = await postSlack('command=%2Fp2p&text=tampered', { signedBody: 'command=%2Fp2p&text=hello' });
        (await res.text()).should.match(/Wrong signature/);
    });

    it('rejects a deeply nested JSON body without a server error', async () => {
        const depth = 10000;
        const body = '{"a":'.repeat(depth) + '1' + '}'.repeat(depth);
        const res = await postSlack(body, { contentType: 'application/json' });
        res.status.should.equal(200);
        (await res.text()).should.match(/Wrong signature/);
    });
});
