'use strict';

/**
 * Room moderation: rules set by the presenters and applied to everyone else.
 * The signaling server keeps the rules ('moderation' event and server info), this module mirrors
 * them on the presenter switches and tells the client what the local peer is not allowed to do.
 */

/** Restrictions: text shown when the rule is active (also on a blocked attempt) and once it is lifted */
const MODERATION_NOTICES = {
    audio_cant_unmute: (t) => ({
        on: t('The presenter does not allow participants to unmute'),
        off: t('You can unmute again'),
    }),
    video_cant_unhide: (t) => ({
        on: t('The presenter does not allow participants to turn on the camera'),
        off: t('You can turn on the camera again'),
    }),
    screen_cant_share: (t) => ({
        on: t('The presenter does not allow participants to share the screen'),
        off: t('You can share the screen again'),
    }),
    chat_cant_publicly: (t) => ({
        on: t('The presenter does not allow participants to write in the public chat'),
        off: t('You can write in the public chat again'),
    }),
    chat_cant_privately: (t) => ({
        on: t('The presenter does not allow participants to send private messages'),
        off: t('You can send private messages again'),
    }),
    chat_cant_save: (t) => ({
        on: t('The presenter does not allow participants to save the chat'),
        off: t('You can save the chat again'),
    }),
    files_cant_share: (t) => ({
        on: t('The presenter does not allow participants to share files'),
        off: t('You can share files again'),
    }),
    media_cant_sharing: (t) => ({
        on: t('The presenter does not allow participants to share media'),
        off: t('You can share media again'),
    }),
    polls_cant_create: (t) => ({
        on: t('The presenter does not allow participants to create polls or quizzes'),
        off: t('You can create polls and quizzes again'),
    }),
    editor_cant_save: (t) => ({
        on: t('The presenter does not allow participants to save or copy the editor'),
        off: t('You can save and copy the editor again'),
    }),
    whiteboard_cant_save: (t) => ({
        on: t('The presenter does not allow participants to save the whiteboard'),
        off: t('You can save the whiteboard again'),
    }),
};

/** Features guests can or can't use, by their name in Settings > Moderation: same texts for all of them */
const MODERATION_FEATURES = {
    chat_cant_use: 'Chat',
    polls_cant_use: 'Polls and quizzes',
    whiteboard_cant_use: 'Whiteboard',
    editor_cant_use: 'Shared editor',
    snapshot_cant_take: 'Snapshots',
    recording_cant_start: 'Recording',
    reactions_cant_send: 'Reactions',
    hand_cant_raise: 'Raise hand',
    transcription_cant_use: 'Transcription',
};

/** Denied rules of each preset, same as app/src/guestPermissions.js: a preset replaces all the restrictions */
const MODERATION_PRESETS = {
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
};

/** Everything a preset sets, the rules about how participants join are not restrictions */
const MODERATION_RESTRICTIONS = [...Object.keys(MODERATION_NOTICES), ...Object.keys(MODERATION_FEATURES)];

/** A held key or repeated clicks must not stack the same notice */
const MODERATION_NOTICE_INTERVAL_MS = 2000;

class RoomModeration {
    /**
     * @param {object} options
     * @param {HTMLInputElement[]} options.switches checkboxes with data-moderation-rule="<rule>" (checked = blocked)
     *                                              or data-guest-rule="<rule>" (checked = allowed)
     * @param {HTMLSelectElement} [options.presetSelect] what participants can use, chosen at once
     * @param {HTMLElement[]} [options.presetHints] data-guest-preset="<preset>", shown for the current one
     * @param {HTMLElement} [options.lockedHint] shown when the server owner locked some rules
     * @param {function} options.send ({ rule, status } or { rules, initial? }) => void
     * @param {object} [options.saved] { rule: boolean } choices of this presenter in the previous meetings
     * @param {function} [options.save] (saved) => void
     * @param {function} options.isPresenter () => boolean, local peer
     * @param {function} options.isPeerPresenter (peer_id) => boolean
     * @param {function} options.notify (type, text) => void, type: 'warning' | 'info'
     * @param {function} [options.translate] (text) => string
     */
    constructor(options) {
        this.switches = [...options.switches];
        this.presetSelect = options.presetSelect;
        this.presetHints = [...(options.presetHints || [])];
        this.lockedHint = options.lockedHint;
        this.send = options.send;
        this.saved = { ...options.saved };
        this.save = options.save || (() => {});
        this.isPresenter = options.isPresenter;
        this.isPeerPresenter = options.isPeerPresenter;
        this.notify = options.notify;
        this.translate = options.translate || ((text) => window.i18n?.t?.(text, 'labels') || text);
        this.rules = {};
        this.policy = {}; // { rule: 'on' | 'presenters' | 'off' } locked by the server owner
        this.lastNotices = {};

        this.switches.forEach((input) =>
            input.addEventListener('change', () => {
                const { guestRule, moderationRule } = input.dataset;
                const rule = guestRule || moderationRule;
                const status = guestRule ? !input.checked : input.checked;
                this.send({ rule, status });
                this.remember({ [rule]: status });
            })
        );
        this.presetSelect?.addEventListener('change', () => this.applyPreset(this.presetSelect.value));
    }

    /**
     * Rules from the signaling server (replace the current ones)
     * @param {object} data { rules, rule?, status?, preset? } rule and status, or preset, only when a presenter just
     *                      changed them
     */
    update(data) {
        this.rules = data?.rules && typeof data.rules === 'object' ? { ...data.rules } : {};
        this.switches.forEach((input) => {
            const { guestRule, moderationRule } = input.dataset;
            input.checked = guestRule ? !this.isActive(guestRule) : this.isActive(moderationRule);
        });
        this.renderPreset();
        if (this.isPresenter()) return;
        const t = this.translate;
        if (data?.preset) this.notify('info', t('The presenter changed what guests can use'));
        if (!data?.rule) return;
        const notice = this.getNotice(data.rule);
        if (notice) this.notify('info', data.status ? notice.on : notice.off);
    }

    getNotice(rule) {
        const t = this.translate;
        if (Object.hasOwn(MODERATION_NOTICES, rule)) return MODERATION_NOTICES[rule](t);
        if (!Object.hasOwn(MODERATION_FEATURES, rule)) return null;
        const name = t(MODERATION_FEATURES[rule]);
        return {
            on: `${name}: ${t('The presenter turned this feature off for guests')}`,
            off: `${name}: ${t('You can use it again')}`,
        };
    }

    /**
     * Rules locked by the server owner (POLICY_*): shown, but presenters can't change them
     * @param {object} policy { rule: 'on' | 'presenters' | 'off' }
     */
    setPolicy(policy) {
        const t = this.translate;
        this.policy = policy && typeof policy === 'object' ? { ...policy } : {};
        this.switches.forEach((input) => {
            const rule = input.dataset.guestRule || input.dataset.moderationRule;
            input.disabled = this.isLocked(rule);
            const row = input.closest('tr');
            row.querySelector('.policy-hint')?.remove();
            row.classList.toggle('policy-locked', input.disabled);
            if (!input.disabled) return;
            const hint = row.ownerDocument.createElement('small');
            hint.className = 'policy-hint';
            hint.textContent = this.isOff(rule)
                ? t('Turned off for everyone by your administrator')
                : t('Managed by your administrator');
            row.querySelector('.settings-option-copy').append(hint);
        });
        this.lockedHint?.classList.toggle('hidden', !Object.keys(this.policy).length);
        this.renderPreset();
    }

    applyPreset(name) {
        if (!Object.hasOwn(MODERATION_PRESETS, name)) return;
        const rules = Object.fromEntries(
            MODERATION_RESTRICTIONS.map((rule) => [rule, MODERATION_PRESETS[name].includes(rule)])
        );
        this.send({ rules });
        this.remember(rules);
    }

    /** Keep my choices for the next meetings. What the server owner locked keeps the previous one, for when it is unlocked */
    remember(rules) {
        for (const [rule, status] of Object.entries(rules)) {
            if (!this.isLocked(rule)) this.saved[rule] = status;
        }
        this.save(this.saved);
    }

    /** Presenter that joins: its saved choices, ignored by the server once the room has its own */
    restore() {
        if (!this.isPresenter()) return;
        const rules = this.switches.map(({ dataset }) => dataset.guestRule || dataset.moderationRule);
        this.send({
            rules: Object.fromEntries(rules.map((rule) => [rule, this.saved[rule] === true])),
            initial: true,
        });
    }

    /**
     * @returns {string} preset matching the current rules, what is locked does not depend on it
     */
    getPreset() {
        const isFree = (rule) => !this.isLocked(rule);
        const active = MODERATION_RESTRICTIONS.filter((rule) => isFree(rule) && this.isActive(rule));
        const isCurrent = (rules) => {
            const expected = rules.filter(isFree);
            return expected.length === active.length && expected.every((rule) => active.includes(rule));
        };
        return Object.keys(MODERATION_PRESETS).find((name) => isCurrent(MODERATION_PRESETS[name])) || 'custom';
    }

    renderPreset() {
        if (!this.presetSelect) return;
        const preset = this.getPreset();
        this.presetSelect.value = preset;
        this.presetHints.forEach((hint) => hint.classList.toggle('hidden', hint.dataset.guestPreset !== preset));
    }

    isLocked(rule) {
        return Object.hasOwn(this.policy, rule);
    }

    /**
     * @param {string} rule
     * @returns {boolean} turned off by the server owner for everyone, presenters included
     */
    isOff(rule) {
        return this.isLocked(rule) && this.policy[rule] === 'off';
    }

    isActive(rule) {
        return this.rules[rule] === true;
    }

    /**
     * @param {string} rule
     * @returns {boolean} the rule applies to the local peer
     */
    isBlocked(rule) {
        return this.isActive(rule) && (this.isOff(rule) || !this.isPresenter());
    }

    /**
     * @param {string} rule
     * @param {string} peer_id
     * @returns {boolean} the rule applies to a remote peer
     */
    isPeerBlocked(rule, peer_id) {
        return this.isActive(rule) && (this.isOff(rule) || !this.isPeerPresenter(peer_id));
    }

    /**
     * Check the rule before a local action, and explain why when it is not allowed
     * @param {string} rule
     * @returns {boolean} blocked
     */
    block(rule) {
        if (!this.isBlocked(rule)) return false;
        const now = Date.now();
        if (now - (this.lastNotices[rule] || 0) >= MODERATION_NOTICE_INTERVAL_MS) {
            this.lastNotices[rule] = now;
            const t = this.translate;
            const text = this.isLocked(rule)
                ? t('Your administrator turned this feature off')
                : this.getNotice(rule)?.on;
            this.notify('warning', text);
        }
        return true;
    }
}
