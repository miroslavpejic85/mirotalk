'use strict';

const crypto = require('crypto');

const TURN_CREDENTIAL_TTL = 24 * 60 * 60; // seconds

/**
 * Temporary TURN credential, checked by coturn with the same secret (use-auth-secret, static-auth-secret)
 * @param {string} secret TURN_SERVER_SECRET
 * @returns {{username: string, credential: string}}
 */
function createTurnCredential(secret) {
    const username = String(Math.floor(Date.now() / 1000) + TURN_CREDENTIAL_TTL);
    const credential = crypto.createHmac('sha1', secret).update(username).digest('base64');
    return { username, credential };
}

/**
 * Call it for every join: with a secret the TURN credentials expire
 * @param {{stun: object, turn: object}} webrtc config.webrtc
 * @returns {object[]} RTCPeerConnection iceServers
 */
function getIceServers({ stun, turn }) {
    const iceServers = [];
    // Stun is mandatory for not internal network
    if (stun.enabled && stun.url) iceServers.push({ urls: stun.url });
    // Turn is recommended if direct peer to peer connection is not possible
    if (turn.enabled && turn.url) {
        const { url: urls, username, credential, secret } = turn;
        if (secret) iceServers.push({ urls, ...createTurnCredential(secret) });
        else if (username && credential) iceServers.push({ urls, username, credential });
    }
    return iceServers;
}

module.exports = { getIceServers };
