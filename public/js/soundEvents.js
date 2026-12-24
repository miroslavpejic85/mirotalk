'use strict';

/**
 * Decides which meeting sounds play. Each sound belongs to an event that can be turned on or off:
 * server lock (SOUND_LOCKED) -> user's choice -> server default (SOUND_*).
 * Any other event (alerts, polls, breakout rooms...) only follows the "Meeting sounds" switch.
 */
const SoundEvents = (() => {
    const EVENTS = [
        'chatPublic',
        'chatPrivate',
        'fileReceived',
        'participants',
        'raiseHand',
        'reactions',
        'lobby',
        'recording',
        'interface',
    ];

    // Usual event of the sound files, callers pass the event when they use a file for something else
    const EVENT_BY_SOUND = {
        addPeer: 'participants',
        removePeer: 'participants',
        raiseHand: 'raiseHand',
        recStart: 'recording',
        recStop: 'recording',
        click: 'interface',
        delete: 'interface',
        download: 'interface',
        locked: 'interface',
        newMessage: 'interface', // panels and dialogs opened by the user
        off: 'interface',
        ok: 'interface',
        on: 'interface',
        snapshot: 'interface',
        speech: 'interface',
        switch: 'interface',
    };

    // At most one sound per interval, however many messages arrive
    const RATE_LIMITED = ['chatPublic', 'chatPrivate'];
    const DEFAULT_CHAT_INTERVAL = 5; // seconds

    const lastPlayedAt = new Map(); // event -> ms

    /**
     * @param {string} event one of EVENTS, always enabled if it is not
     * @param {object} state
     * @param {object} state.config server settings (buttons.sounds)
     * @param {object} state.choices events explicitly turned on or off by the user
     * @returns {boolean}
     */
    function isEnabled(event, { config, choices } = {}) {
        if (!EVENTS.includes(event)) return true;
        const serverDefault = config?.[event] !== false;
        if (config?.locked) return serverDefault;
        return typeof choices?.[event] === 'boolean' ? choices[event] : serverDefault;
    }

    /**
     * Check if a sound should play now, and count it for the chat rate limit
     * @param {string} name sound file name
     * @param {string} event optional, when the file is not used for its usual event
     * @param {object} state see isEnabled
     * @param {number} now monotonic time in ms
     * @returns {boolean}
     */
    function shouldPlay(name, event, state, now = performance.now()) {
        const soundEvent = event || EVENT_BY_SOUND[name];
        if (!isEnabled(soundEvent, state)) return false;
        if (!RATE_LIMITED.includes(soundEvent)) return true;
        const interval = (state?.config?.chatInterval ?? DEFAULT_CHAT_INTERVAL) * 1000;
        if (lastPlayedAt.has(soundEvent) && now - lastPlayedAt.get(soundEvent) < interval) return false;
        lastPlayedAt.set(soundEvent, now);
        return true;
    }

    return { EVENTS, isEnabled, shouldPlay };
})();

window.SoundEvents = SoundEvents;
