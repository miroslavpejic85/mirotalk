'use strict';

const crypto = require('crypto');

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Host logins (HOST_PROTECTED), tied to the browser that logged in by a random session cookie.
 * Never by IP address: it is shared by everyone behind the same NAT, VPN or proxy.
 */
module.exports = class Host {
    constructor(cookieName = 'mirotalk_p2p_host') {
        this.cookieName = cookieName;
        this.sessions = new Map(); // sha256 of the cookie value => expiration (ms)
    }

    /**
     * Start a new host session and send its cookie
     * @param {object} req
     * @param {object} res
     */
    login(req, res) {
        this.logout(req);
        this.removeExpiredSessions();
        const sessionId = crypto.randomBytes(32).toString('base64url');
        this.addSession(this.hash(sessionId), Date.now() + SESSION_TTL_MS);
        res.cookie(this.cookieName, sessionId, {
            httpOnly: true,
            sameSite: 'lax',
            secure: Boolean(req.secure),
            path: '/',
        });
    }

    /**
     * Start a host session unless this browser already has one
     * @param {object} req
     * @param {object} res
     */
    ensureLogin(req, res) {
        if (!this.isLoggedIn(req)) this.login(req, res);
    }

    /**
     * Check if the request comes from a browser logged in as host
     * @param {object} req HTTP request or Socket.IO handshake
     * @returns boolean
     */
    isLoggedIn(req) {
        return this.sessions.get(this.getSessionKey(req)) > Date.now();
    }

    /**
     * End the host session of the browser that sent the request
     * @param {object} req HTTP request or Socket.IO handshake
     * @returns boolean true if there was one
     */
    logout(req) {
        const key = this.getSessionKey(req);
        return this.sessions.has(key) && this.deleteSession(key);
    }

    /**
     * Check if at least one host is logged in
     * @returns boolean
     */
    hasSessions() {
        this.removeExpiredSessions();
        return this.sessions.size > 0;
    }

    addSession(key, expiresAt) {
        this.sessions.set(key, expiresAt);
    }

    deleteSession(key) {
        return this.sessions.delete(key);
    }

    removeExpiredSessions() {
        const now = Date.now();
        for (const [key, expiresAt] of this.sessions) {
            if (expiresAt <= now) this.deleteSession(key);
        }
    }

    getSessionKey(req) {
        const prefix = `${this.cookieName}=`;
        const cookie = String(req?.headers?.cookie || '')
            .split(';')
            .map((entry) => entry.trim())
            .find((entry) => entry.startsWith(prefix));
        return cookie ? this.hash(cookie.slice(prefix.length)) : null;
    }

    hash(sessionId) {
        return crypto.createHash('sha256').update(sessionId).digest('hex');
    }
};
