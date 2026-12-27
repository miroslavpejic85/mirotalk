'use strict';

/**
 * Who can use the AI assistants, paid by the server owner (server-authoritative).
 * The *_ALLOWED_USERS allowlist of each provider is the upper limit: the mode picked by a presenter can only restrict it.
 * The state lives outside peers[room] so it never reaches the clients with the peers list.
 */

const { createRateLimiter } = require('./lib/chatTranslation');

// AI providers, by their key in the config. To add one: an entry here, its request handler gated by
// getAiDenial + prepareAiRequest in server.js, and its row in Settings > Moderation.
const PROVIDERS = {
    chatGPT: { name: 'ChatGPT', env: 'CHATGPT_ALLOWED_USERS' },
};

const MODES = ['everyone', 'presenters', 'selected', 'nobody'];

// Shared by all the providers, 0 = unlimited
const LIMITS = {
    perMinute: { env: 'AI_RATE_LIMIT', defaultValue: 20 },
    perDay: { env: 'AI_DAILY_LIMIT', defaultValue: 0 },
    maxPromptChars: { env: 'AI_MAX_PROMPT_CHARS', defaultValue: 10000 },
    maxContextChars: { env: 'AI_MAX_CONTEXT_CHARS', defaultValue: 60000 },
};
const MAX_CONTEXT_MESSAGES = 20; // 10 exchanges

function isProvider(provider) {
    return typeof provider === 'string' && Object.hasOwn(PROVIDERS, provider);
}

/**
 * @param {string|string[]} value comma-separated list, or a JSON array like PRESENTERS
 * @returns {string[]}
 */
function parseAllowedUsers(value) {
    let list = value;
    if (typeof value === 'string') {
        try {
            list = JSON.parse(value);
        } catch {
            list = value;
        }
        if (!Array.isArray(list)) list = value.split(',');
    }
    return Array.isArray(list) ? list.map((entry) => String(entry).trim()).filter(Boolean) : [];
}

/**
 * Falls back to the env variables, so an older config.js without these keys can't silently leave the AI open
 * @param {object} config central configuration
 * @returns {object} { provider: string[] }
 */
function resolveAllowedUsers(config = {}, env = process.env) {
    const allowedUsers = {};
    for (const [provider, { env: envKey }] of Object.entries(PROVIDERS)) {
        const list = parseAllowedUsers(config?.[provider]?.allowedUsers);
        allowedUsers[provider] = list.length ? list : parseAllowedUsers(env[envKey]);
    }
    return allowedUsers;
}

function resolveLimits(configured = {}, env = process.env) {
    const limits = {};
    for (const [key, { env: envKey, defaultValue }] of Object.entries(LIMITS)) {
        const values = [configured?.[key], parseInt(env[envKey], 10)];
        limits[key] = values.find((limit) => Number.isFinite(limit) && limit >= 0) ?? defaultValue;
    }
    return limits;
}

/**
 * Verified identity of a peer: host login username and/or OIDC user, null for guests.
 * Never built from the display name or any other value the client can choose.
 */
function createIdentity({ username = null, oidcUser = null } = {}) {
    const login = typeof username === 'string' && username ? username : null;
    const sub = typeof oidcUser?.sub === 'string' && oidcUser.sub ? oidcUser.sub : null;
    if (!login && !sub) return null;

    const isEmailVerified = oidcUser?.email_verified !== false && oidcUser?.email_verified !== 'false';
    const email = sub && isEmailVerified && typeof oidcUser.email === 'string' ? oidcUser.email.toLowerCase() : null;
    return { username: login, sub, email: email || null };
}

function identityKey(identity) {
    if (identity?.username) return `host:${identity.username}`;
    if (identity?.sub) return `oidc:${identity.sub}`;
    return null;
}

// An empty list means no restriction, '*' any logged-in user
function isAllowedUser(identity, list) {
    if (!list.length) return true;
    if (!identity) return false;
    if (list.includes('*')) return true;
    return (
        (identity.username !== null && list.includes(identity.username)) ||
        (identity.sub !== null && list.includes(identity.sub)) ||
        (identity.email !== null && list.some((entry) => entry.toLowerCase() === identity.email))
    );
}

/**
 * Peers are described by { id, identity, browserId, isPresenter }. A selected person keeps its access after a reload
 * or a move to a breakout room: by login or, for the guests, by browser id (never shared with the other peers).
 */
class AiAccess {
    /**
     * @param {object} allowedUsers { provider: string[] }
     * @param {string|null} lockedMode one of MODES set by the server owner for every room (POLICY_AI_CHAT)
     */
    constructor(allowedUsers = {}, lockedMode = null) {
        this.allowedUsers = allowedUsers;
        this.lockedMode = lockedMode;
        this.rooms = new Map(); // room_id -> { provider: { mode, selected: Set(peer key), isConfigured } }
    }

    getPolicy(roomId, provider) {
        const policy = this.rooms.get(roomId)?.[provider] || { mode: 'everyone', selected: new Set() };
        return this.lockedMode ? { ...policy, mode: this.lockedMode } : policy;
    }

    setPolicy(roomId, provider, policy) {
        this.rooms.set(roomId, { ...this.rooms.get(roomId), [provider]: policy });
    }

    getAllowedUsers(provider) {
        return this.allowedUsers[provider] || [];
    }

    peerKey({ id, identity, browserId }) {
        return identityKey(identity) || (browserId ? `browser:${browserId}` : `peer:${id}`);
    }

    isAllowedByServer(provider, peer) {
        return isAllowedUser(peer.identity || null, this.getAllowedUsers(provider));
    }

    canManage(provider, peer) {
        return !this.lockedMode && peer.isPresenter === true && this.isAllowedByServer(provider, peer);
    }

    /**
     * @returns {null|'server'|'presenter'} null when the peer can use the assistant, else who denies it
     */
    getDenial(roomId, provider, peer) {
        if (!this.isAllowedByServer(provider, peer)) return 'server';
        const { mode, selected } = this.getPolicy(roomId, provider);
        const isAllowed =
            mode === 'everyone' ||
            (mode === 'presenters' && peer.isPresenter === true) ||
            (mode === 'selected' && (peer.isPresenter === true || selected.has(this.peerKey(peer))));
        if (isAllowed) return null;
        return this.lockedMode ? 'server' : 'presenter';
    }

    /**
     * @param {string} roomId
     * @param {string} provider
     * @param {string} mode
     * @param {boolean} initial choice saved by a presenter that joins: never overrides one already made in the room
     * @returns {boolean} applied
     */
    setMode(roomId, provider, mode, initial = false) {
        if (this.lockedMode || !isProvider(provider) || !MODES.includes(mode)) return false;
        const policy = this.getPolicy(roomId, provider);
        if (initial && policy.isConfigured) return false;
        this.setPolicy(roomId, provider, { ...policy, mode, isConfigured: true });
        return true;
    }

    setSelected(roomId, provider, peer, isSelected) {
        if (!isProvider(provider) || !this.isAllowedByServer(provider, peer)) return false;
        const policy = this.getPolicy(roomId, provider);
        const key = this.peerKey(peer);
        if (isSelected) policy.selected.add(key);
        else policy.selected.delete(key);
        this.setPolicy(roomId, provider, policy);
        return true;
    }

    hasSelectedMode(roomId) {
        return Object.keys(PROVIDERS).some((provider) => this.getPolicy(roomId, provider).mode === 'selected');
    }

    copy(fromRoomId, toRoomId) {
        for (const provider of Object.keys(PROVIDERS)) {
            const { mode, selected } = this.getPolicy(fromRoomId, provider);
            this.setPolicy(toRoomId, provider, { mode, selected: new Set(selected), isConfigured: true });
        }
    }

    clear(roomId) {
        this.rooms.delete(roomId);
    }

    /**
     * What one peer needs to render its UI. The people lists go only to who can manage them.
     * @param {string} roomId
     * @param {object} peer
     * @param {object[]} members people in the same room as the peer
     * @returns {object} { provider: { mode, canUse, reason, canManage, isLocked, restricted?, eligible?, selected? } }
     */
    getState(roomId, peer, members) {
        const state = {};
        for (const provider of Object.keys(PROVIDERS)) {
            const { mode, selected } = this.getPolicy(roomId, provider);
            const reason = this.getDenial(roomId, provider, peer);
            const canManage = this.canManage(provider, peer);
            state[provider] = { mode, canUse: reason === null, reason, canManage, isLocked: !!this.lockedMode };
            if (!canManage) continue;

            const eligible =
                mode === 'selected' ? members.filter((member) => this.isAllowedByServer(provider, member)) : [];
            Object.assign(state[provider], {
                restricted: this.getAllowedUsers(provider).length > 0,
                eligible: eligible.map(({ id }) => id),
                selected: eligible.filter((member) => selected.has(this.peerKey(member))).map(({ id }) => id),
            });
        }
        return state;
    }
}

/**
 * Requests per user. Guests are counted per connection in the minute limit (an office or a classroom may
 * share one IP) and per IP in the daily one, that a reconnection must not reset.
 */
function createUsageLimiter({ perMinute, perDay }) {
    const minuteLimiter = perMinute > 0 ? createRateLimiter(perMinute, 60 * 1000) : null;
    let day = null;
    let dayUsage = new Map();

    return {
        allow({ id, identity, ip }) {
            const userKey = identityKey(identity);
            if (minuteLimiter && !minuteLimiter.allow(userKey || `peer:${id}`)) return false;
            if (!perDay) return true;

            const today = new Date().toISOString().slice(0, 10);
            if (today !== day) {
                day = today;
                dayUsage = new Map();
            }
            const dayKey = userKey || `ip:${ip}`;
            const count = dayUsage.get(dayKey) || 0;
            if (count >= perDay) return false;
            dayUsage.set(dayKey, count + 1);
            return true;
        },
        removePeer(id) {
            minuteLimiter?.remove(`peer:${id}`);
        },
    };
}

/**
 * Validate a prompt and its client supplied history, dropping the oldest messages over the limits.
 * @returns {{context: Array<{role: string, content: string}>}|{error: string}} context ready to be sent, prompt included
 */
function prepareConversation(prompt, history, { maxPromptChars, maxContextChars }) {
    if (typeof prompt !== 'string' || !prompt.trim() || !Array.isArray(history)) return { error: 'Invalid request' };
    if (maxPromptChars && prompt.length > maxPromptChars) {
        return { error: `Your message is too long, the maximum is ${maxPromptChars} characters` };
    }

    const messages = history
        .filter((entry) => ['user', 'assistant'].includes(entry?.role) && typeof entry.content === 'string')
        .map(({ role, content }) => ({ role, content }));

    const oldest = Math.max(0, messages.length - (MAX_CONTEXT_MESSAGES - 1));
    let start = messages.length;
    let size = 0;
    while (start > oldest) {
        size += messages[start - 1].content.length;
        if (maxContextChars && size > maxContextChars) break;
        start--;
    }
    // Never start from an answer whose question was dropped
    while (start > 0 && messages[start]?.role === 'assistant') start++;

    return { context: [...messages.slice(start), { role: 'user', content: prompt }] };
}

module.exports = {
    AiAccess,
    PROVIDERS,
    isProvider,
    parseAllowedUsers,
    resolveAllowedUsers,
    resolveLimits,
    createIdentity,
    isAllowedUser,
    createUsageLimiter,
    prepareConversation,
};
