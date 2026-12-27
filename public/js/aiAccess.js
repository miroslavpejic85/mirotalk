'use strict';

/**
 * Who can use the AI assistants in the room. The signaling server decides ('aiAccess' event and server info),
 * this module mirrors its answer on the presenter controls and tells the client what the local peer can do.
 */
class AiAccess {
    /**
     * @param {object} options
     * @param {object} options.providers { key: { name, select, hint } } one per AI assistant: its name, who can use it
     *                                   (HTMLSelectElement) and the text explaining the current choice (HTMLElement)
     * @param {function} options.send (data) => void, { provider, mode, initial? } or { provider, peer_id, allowed }
     * @param {object} [options.saved] { provider: mode } choices of this presenter in the previous meetings
     * @param {function} [options.save] (saved) => void
     * @param {function} options.onChange () => void, the access or the people to choose changed
     * @param {function} options.notify (type, text) => void, type: 'warning' | 'info'
     * @param {function} [options.translate] (text) => string
     */
    constructor(options) {
        this.providers = options.providers;
        this.send = options.send;
        this.onChange = options.onChange;
        this.notify = options.notify;
        this.translate = options.translate || ((text) => window.i18n?.t?.(text, 'labels') || text);
        this.access = {};
        this.saved = { ...options.saved };
        this.save = options.save || (() => {});

        for (const [provider, { select }] of Object.entries(this.providers)) {
            select.addEventListener('change', () => {
                this.send({ provider, mode: select.value });
                this.saved[provider] = select.value;
                this.save(this.saved);
            });
        }
    }

    /** Presenter that joins: its saved choices, ignored by the server once the room has its own */
    restore() {
        for (const provider of Object.keys(this.providers)) {
            if (!this.get(provider).canManage) continue;
            this.send({ provider, mode: this.saved[provider] || 'everyone', initial: true });
        }
    }

    get(provider) {
        return this.access[provider] || { mode: 'everyone', canUse: true, canManage: false };
    }

    canUse(provider) {
        return this.get(provider).canUse;
    }

    /**
     * Access from the signaling server (replaces the current one)
     * @param {object} data { access, silent? } silent when nothing changed for the people in the room
     */
    update(data) {
        if (!data?.access) return;
        const t = this.translate;
        const providers = Object.keys(this.providers);
        const couldUse = Object.fromEntries(providers.map((provider) => [provider, this.canUse(provider)]));
        this.access = data.access;
        providers.forEach((provider) => this.render(provider));
        this.onChange();
        if (data.silent) return;
        for (const provider of providers) {
            if (couldUse[provider] === this.canUse(provider)) continue;
            const text = this.canUse(provider) ? t('You can now use {name}') : t('You can no longer use {name}');
            this.notify('info', this.withName(text, provider));
        }
    }

    withName(text, provider) {
        return text.replace('{name}', () => this.providers[provider].name);
    }

    render(provider) {
        const { select, hint } = this.providers[provider];
        const { mode, canManage } = this.get(provider);
        select.value = mode;
        select.disabled = !canManage;
        hint.textContent = this.getHint(provider);
    }

    getHint(provider) {
        const t = this.translate;
        const { mode, canManage, isLocked, restricted } = this.get(provider);
        if (isLocked) return t('Managed by your administrator');
        if (!canManage) return t('Only presenters allowed by the server can change this');
        if (mode === 'nobody') return t('Nobody can use it, presenters included');
        if (mode === 'selected') {
            return t('Presenters and the people you allow from their menu in the participants list');
        }
        return restricted ? t('Only people allowed by the server can use it') : t('Choose who can use it in this room');
    }

    /** Explain why the AI assistant can't be used */
    warn(provider) {
        const t = this.translate;
        const text =
            this.get(provider).reason === 'server'
                ? t('You are not allowed to use {name} on this server')
                : t('The presenter does not allow you to use {name}');
        this.notify('warning', this.withName(text, provider));
    }

    /**
     * @param {string} provider
     * @param {string} peer_id
     * @param {boolean} isPeerPresenter presenters already have access
     * @returns {null|'allow'|'remove'} what the local presenter can do for this participant
     */
    getPeerAction(provider, peer_id, isPeerPresenter) {
        const { mode, canManage, eligible, selected } = this.get(provider);
        if (!canManage || mode !== 'selected' || isPeerPresenter || !eligible?.includes(peer_id)) return null;
        return selected.includes(peer_id) ? 'remove' : 'allow';
    }

    /**
     * Participants list badge: who has access while only selected people can use the assistant, presenters included
     * @param {string} provider
     * @param {string} peer_id
     * @param {boolean} isPeerPresenter
     * @returns {boolean}
     */
    hasPeerBadge(provider, peer_id, isPeerPresenter) {
        const { mode, canManage, eligible, selected } = this.get(provider);
        if (!canManage || mode !== 'selected' || !eligible?.includes(peer_id)) return false;
        return isPeerPresenter || selected.includes(peer_id);
    }

    setPeer(provider, peer_id, allowed) {
        this.send({ provider, peer_id, allowed });
    }
}
