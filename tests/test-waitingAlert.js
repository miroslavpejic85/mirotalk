'use strict';

const assert = require('assert/strict');
const he = require('he');
const sinon = require('sinon');
const proxyquire = require('proxyquire').noPreserveCache();

function setup(email = {}) {
    const sendMail = sinon.stub().resolves();
    const config = {
        server: { host: 'https://p2p.example.com/' },
        email: {
            alert: true,
            waiting: true,
            host: 'localhost',
            port: 1025,
            username: 'test',
            password: 'test',
            from: 'from@example.com',
            sendTo: 'admin@example.com',
            ...email,
        },
    };
    const mailer = proxyquire('../app/src/lib/nodemailer', {
        nodemailer: { createTransport: () => ({ sendMail }) },
        '../config': { ...config, '@noCallThru': true },
    });
    return { ...mailer, sendMail };
}

describe('test-waitingAlert', () => {
    afterEach(() => sinon.restore());

    it('needs both the alerts and the waiting opt-in', () => {
        for (const email of [{ waiting: false }, { alert: false }]) {
            const { sendWaitingAlert, sendMail } = setup(email);
            assert.equal(sendWaitingAlert({ room_id: 'a' }), false);
            assert.equal(sendMail.callCount, 0);
        }
    });

    it('sends one email per room every 10 minutes', () => {
        const clock = sinon.useFakeTimers({ now: Date.now(), toFake: ['Date'] });
        const { sendWaitingAlert, sendMail } = setup();
        assert.equal(sendWaitingAlert({ room_id: 'a' }), true);
        assert.equal(sendWaitingAlert({ room_id: 'a' }), false);
        assert.equal(sendWaitingAlert({ room_id: 'b' }), true);
        clock.tick(10 * 60 * 1000);
        assert.equal(sendWaitingAlert({ room_id: 'a' }), true);
        assert.equal(sendMail.callCount, 3);
        assert.equal(sendMail.firstCall.args[0].to, 'admin@example.com');
    });

    it('caps the alerts of made up rooms, until the hour is over', () => {
        const clock = sinon.useFakeTimers({ now: Date.now(), toFake: ['Date'] });
        const { sendWaitingAlert, sendMail } = setup();
        for (let i = 0; i < 50; i++) sendWaitingAlert({ room_id: `room-${i}` });
        assert.equal(sendMail.callCount, 30);
        clock.tick(60 * 60 * 1000);
        assert.equal(sendWaitingAlert({ room_id: 'later' }), true);
    });

    it('escapes guest values and links to the configured host', () => {
        const { sendWaitingAlert, sendMail } = setup();
        sendWaitingAlert({ room_id: 'my room', peer_name: '<img src=x>' });
        const { html } = sendMail.firstCall.args[0];
        assert.doesNotMatch(html, /<img/);
        assert.equal(he.decode(html.match(/href="([^"]+)"/)[1]), 'https://p2p.example.com/join/my%20room');
    });

    it('escapes guest values and links to the configured host in the join email', () => {
        const { sendEmailAlert, sendMail } = setup();
        const data = {
            room_id: 'my room',
            peer_name: '<a href="https://evil.example/phish">Click here</a>',
            os: '<img src="https://evil.example/track.png">',
            browser: '&lt;b&gt;Chrome',
            domain: 'forged.example',
        };
        sendEmailAlert('join', data);
        const { html } = sendMail.firstCall.args[0];
        assert.doesNotMatch(html, /<a |<img|<b>|&amp;lt;|forged\.example/);
        const text = he.decode(html);
        for (const value of [data.peer_name, data.os, '<b>Chrome']) assert.ok(text.includes(value));
        assert.ok(text.includes('<td>https://p2p.example.com/join/my%20room</td>'));
    });
});
