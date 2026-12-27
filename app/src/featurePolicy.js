'use strict';

/**
 * Feature policy of the server owner (POLICY_* in .env): the upper limit of what presenters choose
 * for the participants in Settings > Moderation.
 *
 *   host       : the presenters decide in the room (default)
 *   on         : participants can always use it, presenters can't change it
 *   presenters : only presenters can use it, presenters can't change it
 *   off        : nobody can use it, presenters included
 */
const VALUES = Object.freeze(['host', 'on', 'presenters', 'off']);

// Same words as the other settings of the .env
const ALIASES = Object.freeze({ '': 'host', true: 'on', false: 'off' });

// rule: moderation rule behind the feature
const FEATURES = Object.freeze({
    screen: { env: 'POLICY_SCREEN_SHARING', rule: 'screen_cant_share' },
    chat: { env: 'POLICY_CHAT', rule: 'chat_cant_use' },
    files: { env: 'POLICY_FILE_SHARING', rule: 'files_cant_share' },
    media: { env: 'POLICY_MEDIA_SHARING', rule: 'media_cant_sharing' },
    polls: { env: 'POLICY_POLLS', rule: 'polls_cant_use' },
    whiteboard: { env: 'POLICY_WHITEBOARD', rule: 'whiteboard_cant_use' },
    editor: { env: 'POLICY_EDITOR', rule: 'editor_cant_use' },
    snapshot: { env: 'POLICY_SNAPSHOT', rule: 'snapshot_cant_take' },
    reactions: { env: 'POLICY_REACTIONS', rule: 'reactions_cant_send' },
    raiseHand: { env: 'POLICY_RAISE_HAND', rule: 'hand_cant_raise' },
    transcription: { env: 'POLICY_TRANSCRIPTION', rule: 'transcription_cant_use' },
    recording: { env: 'POLICY_RECORDING', rule: 'recording_cant_start' },
    chatSave: { env: 'POLICY_CHAT_SAVE', rule: 'chat_cant_save' },
    editorSave: { env: 'POLICY_EDITOR_SAVE', rule: 'editor_cant_save' },
    whiteboardSave: { env: 'POLICY_WHITEBOARD_SAVE', rule: 'whiteboard_cant_save' },
    aiChat: { env: 'POLICY_AI_CHAT' }, // see aiAccess.js
});

const AI_MODES = Object.freeze({ on: 'everyone', presenters: 'presenters', off: 'nobody' });

class FeaturePolicy {
    /**
     * @param {object} configured config.featurePolicy. A config.js older than this option has no such key:
     * the env variables are read directly, so the policy can't be silently ignored
     * @param {object} env
     */
    constructor(configured = {}, env = process.env) {
        this.values = {};
        this.invalid = []; // reported at startup
        this.rules = {}; // moderation rule -> value, only the locked ones
        for (const [feature, { env: envKey, rule }] of Object.entries(FEATURES)) {
            const raw = String(configured?.[feature] || env[envKey] || '')
                .trim()
                .toLowerCase();
            let value = Object.hasOwn(ALIASES, raw) ? ALIASES[raw] : raw;
            if (!VALUES.includes(value)) {
                // A typo must not open what was meant to be restricted
                this.invalid.push({ env: envKey, value: raw });
                value = 'presenters';
            }
            this.values[feature] = value;
            if (rule && value !== 'host') this.rules[rule] = value;
        }
    }

    isLocked(rule) {
        return Object.hasOwn(this.rules, rule);
    }

    isOff(rule) {
        return this.isLocked(rule) && this.rules[rule] === 'off';
    }

    // null while the presenters decide
    getAiMode() {
        return AI_MODES[this.values.aiChat] || null;
    }
}

module.exports = { FeaturePolicy, FEATURES };
