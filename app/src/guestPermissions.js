'use strict';

const { FEATURES } = require('./featurePolicy');

/**
 * What the participants of one room can use, chosen by who creates the join link: "permissions" in the API token.
 * They are the rules the room starts with, presenters can change them later in Settings > Moderation
 * and the feature policy of the server (POLICY_*) always wins.
 */

// Permission name -> moderation rule that denies it
const PERMISSIONS = Object.freeze({
    microphone: 'audio_cant_unmute',
    camera: 'video_cant_unhide',
    ...Object.fromEntries(
        Object.entries(FEATURES)
            .filter(([, { rule }]) => rule)
            .map(([name, { rule }]) => [name, rule])
    ),
});

// Denied rules, same presets as public/js/roomModeration.js
const PRESETS = Object.freeze({
    open: [],
    webinar: [
        'audio_cant_unmute',
        'video_cant_unhide',
        'screen_cant_share',
        'files_cant_share',
        'media_cant_sharing',
        'polls_cant_create',
        'whiteboard_cant_use',
        'editor_cant_use',
    ],
    private: [
        'chat_cant_save',
        'files_cant_share',
        'editor_cant_save',
        'whiteboard_cant_save',
        'snapshot_cant_take',
        'transcription_cant_use',
        'recording_cant_start',
    ],
});

/**
 * @param {string|object} input preset name, or { preset?, <permission>: boolean }
 * @returns {{rules: object}|{error: string}} rules { rule: boolean }
 */
function parseGuestPermissions(input) {
    const source = typeof input === 'string' ? { preset: input } : input;
    if (!source || typeof source !== 'object' || Array.isArray(source)) {
        return { error: 'permissions must be a preset name or an object' };
    }
    const { preset, ...permissions } = source;
    if (preset !== undefined && (typeof preset !== 'string' || !Object.hasOwn(PRESETS, preset))) {
        return { error: `Unknown preset, use one of: ${Object.keys(PRESETS).join(', ')}` };
    }
    const rules = Object.fromEntries((preset ? PRESETS[preset] : []).map((rule) => [rule, true]));
    for (const [name, allowed] of Object.entries(permissions)) {
        if (!Object.hasOwn(PERMISSIONS, name)) {
            return { error: `Unknown permission "${name}", use: ${Object.keys(PERMISSIONS).join(', ')}` };
        }
        if (typeof allowed !== 'boolean') return { error: `Permission "${name}" must be true or false` };
        rules[PERMISSIONS[name]] = !allowed;
    }
    return { rules };
}

module.exports = { PERMISSIONS, PRESETS, parseGuestPermissions };
