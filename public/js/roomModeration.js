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

/** A held key or repeated clicks must not stack the same notice */
const MODERATION_NOTICE_INTERVAL_MS = 2000;

class RoomModeration {
    /**
     * @param {object} options
     * @param {HTMLInputElement[]} options.switches checkboxes with data-moderation-rule="<rule>"
     * @param {function} options.send (rule, status) => void
     * @param {function} options.isPresenter () => boolean, local peer
     * @param {function} options.isPeerPresenter (peer_id) => boolean
     * @param {function} options.notify (type, text) => void, type: 'warning' | 'info'
     * @param {function} [options.translate] (text) => string
     */
    constructor(options) {
        this.switches = [...options.switches];
        this.isPresenter = options.isPresenter;
        this.isPeerPresenter = options.isPeerPresenter;
        this.notify = options.notify;
        this.translate = options.translate || ((text) => window.i18n?.t?.(text, 'labels') || text);
        this.rules = {};
        this.lastNotices = {};

        this.switches.forEach((input) =>
            input.addEventListener('change', () => options.send(input.dataset.moderationRule, input.checked))
        );
    }

    /**
     * Rules from the signaling server (replace the current ones)
     * @param {object} data { rules, rule?, status? } rule and status only when a presenter just changed it
     */
    update(data) {
        this.rules = data?.rules && typeof data.rules === 'object' ? { ...data.rules } : {};
        this.switches.forEach((input) => {
            input.checked = this.isActive(input.dataset.moderationRule);
        });
        if (!data?.rule || this.isPresenter()) return;
        const notice = this.getNotice(data.rule);
        if (notice) this.notify('info', data.status ? notice.on : notice.off);
    }

    getNotice(rule) {
        return Object.hasOwn(MODERATION_NOTICES, rule) ? MODERATION_NOTICES[rule](this.translate) : null;
    }

    isActive(rule) {
        return this.rules[rule] === true;
    }

    /**
     * @param {string} rule
     * @returns {boolean} the rule applies to the local peer
     */
    isBlocked(rule) {
        return this.isActive(rule) && !this.isPresenter();
    }

    /**
     * @param {string} rule
     * @param {string} peer_id
     * @returns {boolean} the rule applies to a remote peer
     */
    isPeerBlocked(rule, peer_id) {
        return this.isActive(rule) && !this.isPeerPresenter(peer_id);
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
            this.notify('warning', this.getNotice(rule)?.on);
        }
        return true;
    }
}
