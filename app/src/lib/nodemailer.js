'use strict';

const nodemailer = require('nodemailer');
const he = require('he');
const Logs = require('../logs');
const log = new Logs('NodeMailer');

const config = require('../config');

// Email config
const emailCfg = {
    alert: config.email.alert,
    waiting: config.email.waiting,
    host: config.email.host,
    port: config.email.port,
    username: config.email.username,
    password: config.email.password,
    from: config.email.from,
    send_to: config.email.sendTo,
    // Room join params
    https: config.email.https,
    server_port: config.email.serverPort,
};

const isTLSPort = emailCfg.port === 465; // 465 is the default TLS/SSL port
const transport = nodemailer.createTransport({
    host: emailCfg.host,
    port: emailCfg.port,
    secure: isTLSPort, // true for 465, false for other ports
    auth: {
        user: emailCfg.username,
        pass: emailCfg.password,
    },
});

/**
 * Check if passed config is valid
 * @param {object} config
 * @returns bool
 */
function isConfigValid(config) {
    return config.alert && config.host && config.port && config.username && config.password && config.send_to;
}

/**
 * Send Email alert or notification from event
 * @param {string} event
 * @param {object} data
 * @returns void
 */
function sendEmailAlert(event, data) {
    if (!isConfigValid(emailCfg)) return;

    log.info('sendEMailAlert', {
        event: event,
        data: data,
    });

    let subject = false;
    let body = false;

    switch (event) {
        case 'join':
            subject = getJoinRoomSubject(data);
            body = getJoinRoomBody(data);
            break;
        // ...
        default:
            break;
    }

    if (subject && body) sendEmail(subject, body);
}

const WAITING_ROOM_COOLDOWN_MS = 10 * 60 * 1000; // one email per room, whatever the number of guests waiting
const WAITING_ALERTS_WINDOW_MS = 60 * 60 * 1000;
const WAITING_ALERTS_MAX = 30; // whole server: the waiting page is public and room names can be made up
let waitingAlerts = []; // { room_id, time } of the alerts sent in the last hour

/**
 * Email the alerts recipient that a guest is waiting in the lobby or on the "Waiting for host" page
 * @param {object} data { room_id, peer_name, os, browser }
 * @returns {boolean} true if sent
 */
function sendWaitingAlert(data) {
    if (!emailCfg.waiting || !isConfigValid(emailCfg)) return false;

    const { room_id } = data;
    const now = Date.now();

    waitingAlerts = waitingAlerts.filter(({ time }) => now - time < WAITING_ALERTS_WINDOW_MS);

    if (waitingAlerts.some((alert) => alert.room_id === room_id && now - alert.time < WAITING_ROOM_COOLDOWN_MS)) {
        return false;
    }

    if (waitingAlerts.length >= WAITING_ALERTS_MAX) {
        log.warn('Waiting alert skipped, too many alerts in the last hour', { room_id });
        return false;
    }

    waitingAlerts.push({ room_id, time: now });
    sendEmail(`MiroTalk P2P - A guest is waiting in Room ${room_id}`, getWaitingBody(data));
    return true;
}

/**
 * Send Email
 * @param {string} subject
 * @param {string} body html
 */
function sendEmail(subject, body) {
    transport
        .sendMail({
            from: emailCfg.from,
            to: emailCfg.send_to,
            subject: subject,
            html: body,
        })
        .catch((err) => log.error(err));
}

/**
 * Get Join room subject
 * @param {object} data
 * @returns string
 */
function getJoinRoomSubject(data) {
    const { room_id } = data;
    return `MiroTalk P2P - New user Join to Room ${room_id}`;
}

/**
 * Get Join room body template
 * @param {object} data
 * @returns string
 */
function getJoinRoomBody(data) {
    const { peer_name, room_id, domain, os, browser } = data;

    const currentDataTime = getCurrentDataTime();

    const localDomains = ['localhost', '127.0.0.1'];

    const currentDomain = localDomains.some((localDomain) => domain.includes(localDomain))
        ? `${emailCfg.https ? 'https' : 'http'}://${domain}:${emailCfg.server_port}`
        : domain;

    const room_join = `${currentDomain}/join/`;

    return `
        <h1>New user join</h1>
        <style>
            table {
                font-family: arial, sans-serif;
                border-collapse: collapse;
                width: 100%;
            }
            td {
                border: 1px solid #dddddd;
                text-align: left;
                padding: 8px;
            }
            tr:nth-child(even) {
                background-color: #dddddd;
            }
        </style>
        <table>
            <tr>
                <td>User</td>
                <td>${peer_name}</td>
            </tr>
            <tr>
                <td>Os</td>
                <td>${os}</td>
            </tr>
            <tr>
                <td>Browser</td>
                <td>${browser}</td>
            </tr>
            <tr>
                <td>Room</td>
                <td>${room_join}${encodeRoomPath(room_id)}</td>
            </tr>
            <tr>
                <td>Date, Time</td>
                <td>${currentDataTime}</td>
            </tr>
        </table>
    `;
}

/**
 * Get Waiting guest body template
 * @param {object} data
 * @returns string
 */
function getWaitingBody(data) {
    const { peer_name, room_id, os, browser } = data;

    // Configured URL, not the request Host header: anyone can trigger this email with a forged one
    const roomUrl = `${String(config.server.host).replace(/\/+$/, '')}/join/${encodeRoomPath(room_id)}`;

    const rows = [
        ['User', peer_name || 'Guest'],
        ['Os', os],
        ['Browser', browser],
        ['Room', room_id],
        ['Date, Time', getCurrentDataTime()],
    ].filter(([, value]) => value);

    const cell = 'border: 1px solid #dddddd; text-align: left; padding: 8px;';
    const escape = (value) => he.encode(he.decode(String(value)));

    return `
        <h1>A guest is waiting for you</h1>
        <table style="font-family: arial, sans-serif; border-collapse: collapse; width: 100%;">
            ${rows
                .map(
                    ([label, value]) =>
                        `<tr><td style="${cell}">${label}</td><td style="${cell}">${escape(value)}</td></tr>`
                )
                .join('')}
        </table>
        <p><a href="${he.encode(roomUrl)}">Join the room</a></p>
    `;
}

/**
 * Encode a room name for a /join/<room> link
 * @param {string} roomId
 * @returns string
 */
function encodeRoomPath(roomId) {
    try {
        return encodeURIComponent(roomId);
    } catch (err) {
        // A lone surrogate can't be URL-encoded: use the well-formed name instead
        return encodeURIComponent(String(roomId).toWellFormed());
    }
}

/**
 * Get current data and time
 * @returns string
 */
function getCurrentDataTime() {
    const currentTime = new Date().toLocaleString('en-US', log.tzOptions);
    const milliseconds = String(new Date().getMilliseconds()).padStart(3, '0');
    return `${currentTime}:${milliseconds}`;
}

module.exports = {
    sendEmailAlert,
    sendWaitingAlert,
    emailCfg,
};
