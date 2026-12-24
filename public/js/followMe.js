'use strict';

/**
 * Follow me: a presenter leads and the participants see the video or the screen it pinned or focused.
 * The signaling server keeps the state ('followMe' event and server info): { leader_id, leader_name, target },
 * target { type: 'pin' | 'focus', kind: 'video' | 'screen', peer_id } or null when nothing is pinned or focused.
 * Presenters never follow. Participants can still change their own view, until the next change of the leader.
 */

/** Pinning, focusing or changing view go through intermediate layouts: send only the final one */
const FOLLOW_ME_SEND_DELAY_MS = 150;
/** A new tile first gets the participant view chosen by the user (see scheduleParticipantViewRestore) */
const FOLLOW_ME_TILE_DELAY_MS = 300;

class RoomFollowMe {
    /**
     * @param {object} options
     * @param {HTMLInputElement} options.input switch of the presenters
     * @param {function} options.send (action, target?) => void, action: 'start' | 'target' | 'stop'
     * @param {function} options.getMyPeerId () => string
     * @param {function} options.isPresenter () => boolean, local peer
     * @param {function} options.getTarget () => object|null, what the local peer pinned or focused
     * @param {function} options.applyTarget (target|null) => boolean, false when its tile is not there yet
     * @param {function} options.notify (text) => void
     * @param {function} [options.translate] (text) => string
     */
    constructor(options) {
        this.input = options.input;
        this.send = options.send;
        this.getMyPeerId = options.getMyPeerId;
        this.isPresenter = options.isPresenter;
        this.getTarget = options.getTarget;
        this.applyTarget = options.applyTarget;
        this.notify = options.notify;
        this.translate = options.translate || ((text) => window.i18n?.t?.(text, 'labels') || text);

        this.leaderId = null;
        this.leading = false;
        this.target = null;
        this.sentTarget = null;
        this.waitingTile = false;
        this.sendTimer = null;
        this.tileTimer = null;

        this.input.addEventListener('change', () => (this.input.checked ? this.start() : this.send('stop')));
    }

    t(text) {
        return this.translate(text);
    }

    start() {
        this.sentTarget = this.getTarget();
        this.send('start', this.sentTarget);
    }

    /**
     * State received when joining: after a reconnection the leader goes on leading
     * @param {object} data
     */
    join(data) {
        // The previous connection of the leader may not be closed yet
        const isFree = !data?.leader_id || data.leader_id === this.leaderId;
        if (this.leading && this.isPresenter() && isFree) return this.start();
        this.update(data);
    }

    /**
     * State from the signaling server (replaces the current one)
     * @param {object} data { leader_id, leader_name, target }
     */
    update(data) {
        const leaderId = data?.leader_id || null;
        const isNewLeader = leaderId !== this.leaderId;
        this.leaderId = leaderId;
        this.leading = !!leaderId && leaderId === this.getMyPeerId();
        this.target = data?.target || null;
        this.input.checked = this.leading;
        if (isNewLeader) this.notify(this.getNotice(data?.leader_name || ''));
        this.sync();
    }

    getNotice(name) {
        if (this.leading) return this.t('Participants now follow your view');
        if (this.isPresenter()) {
            return this.leaderId
                ? this.t('Participants now follow the view of {name}').replace('{name}', () => name)
                : this.t('Participants no longer follow the view of a presenter');
        }
        return this.leaderId
            ? this.t('Your view now follows {name}').replace('{name}', () => name)
            : this.t('Your view no longer follows the presenter');
    }

    isFollowing() {
        return !!this.leaderId && !this.isPresenter();
    }

    /** Show what the leader shows, or go back to my own view. Also called when my presenter role changes */
    sync() {
        this.waitingTile = !this.applyTarget(this.isFollowing() ? this.target : null);
    }

    /** I pinned, unpinned or focused something: tell the participants when I lead */
    layoutChanged() {
        if (!this.leading) return;
        clearTimeout(this.sendTimer);
        this.sendTimer = setTimeout(() => {
            if (!this.leading) return;
            const target = this.getTarget();
            if (JSON.stringify(target) === JSON.stringify(this.sentTarget)) return;
            this.sentTarget = target;
            this.send('target', target);
        }, FOLLOW_ME_SEND_DELAY_MS);
    }

    /** A video or screen tile was added: it can be the one to show */
    tileAdded() {
        if (!this.waitingTile) return;
        clearTimeout(this.tileTimer);
        this.tileTimer = setTimeout(() => {
            if (this.waitingTile) this.sync();
        }, FOLLOW_ME_TILE_DELAY_MS);
    }
}
