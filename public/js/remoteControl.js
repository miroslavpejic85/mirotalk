'use strict';

/**
 * Remote control with RustDesk: a presenter asks, the participant accepts and shares its RustDesk ID and
 * one-time password, the presenter opens RustDesk. Browsers can't control the system by themselves.
 *
 * The request goes through the signaling server ('remoteControl' event), which checks the presenter role.
 * The answer goes peer-to-peer on the data channel ({ type: 'remoteControl', accepted, id?, password? }),
 * so the credentials never reach the server.
 */
class RemoteControl {
    static ID_REGEX = /^[\w.@:-]{6,64}$/;
    static PASSWORD_REGEX = /^[^\s<>&"'`]{1,64}$/;
    static SETUP_PATH = '/remote-control/setup';

    /**
     * @param {object} options
     * @param {function} options.fire (SweetAlert options) => Promise<result>
     * @param {function} options.render (templateId, data) => string html
     * @param {function} options.sendRequest (peer_id) => void, through the signaling server
     * @param {function} options.sendAnswer (peer_id, answer) => boolean, on the data channel, false if not open
     * @param {function} options.isPresenter () => boolean, local peer
     * @param {function} options.getPeerName (peer_id) => string, empty when the peer is not in the room
     * @param {function} options.notify (type, text) => void, type: 'success' | 'info' | 'warning'
     * @param {function} options.copy (text) => Promise<boolean> copied
     * @param {function} options.open (url) => void
     * @param {function} [options.translate] (text) => string
     */
    constructor(options) {
        Object.assign(this, options);
        this.translate = options.translate || ((text) => window.i18n?.t?.(text, 'labels') || text);
        this.enabled = false;
        this.downloadUrl = null;
        this.asked = new Set(); // peers whose answer I'm waiting for
    }

    /**
     * @param {string} id
     * @returns {string} grouped as RustDesk shows it (123 456 789), other IDs as they are
     */
    static formatId(id) {
        return /^\d+$/.test(id) ? id.replace(/\B(?=(\d{3})+$)/g, ' ') : id;
    }

    t(text) {
        return this.translate(text);
    }

    /**
     * @param {object} data { enabled, download_url } from the signaling server
     */
    configure(data) {
        this.enabled = data?.enabled === true;
        this.downloadUrl = /^(https?:\/\/|\/(?!\/))/i.test(data?.download_url) ? data.download_url : null;
        this.asked.clear();
    }

    canAsk() {
        return this.enabled && this.isPresenter();
    }

    /**
     * Presenter: ask a participant, confirm before
     * @param {string} peer_id
     */
    async ask(peer_id) {
        const name = this.getPeerName(peer_id);
        if (!this.canAsk() || !name) return;

        const { isConfirmed } = await this.fire({
            title: 'Request remote control?',
            html: this.render('tpl-remote-control-ask', { text: { name } }),
            showCancelButton: true,
            confirmButtonText: 'Send request',
            cancelButtonText: 'Cancel',
            focusCancel: true,
        });
        // The role and the participant may be gone meanwhile
        if (!isConfirmed || !this.canAsk() || !this.getPeerName(peer_id)) return;

        this.asked.add(peer_id);
        this.sendRequest(peer_id);
        this.notify('success', this.t('Remote control requested. Waiting for confirmation...'));
    }

    /**
     * Participant: a presenter asks to control my device
     * @param {object} data { peer_id, peer_name, setup_token } from the signaling server
     */
    async handleRequest({ peer_id, peer_name, setup_token }) {
        if (!this.enabled) return;

        // The setup page of this server opens only with the token of a request
        const downloadUrl =
            this.downloadUrl === RemoteControl.SETUP_PATH && typeof setup_token === 'string'
                ? `${this.downloadUrl}?t=${encodeURIComponent(setup_token)}`
                : this.downloadUrl;

        const { isConfirmed, value } = await this.fire({
            allowOutsideClick: false,
            allowEscapeKey: false,
            title: 'Remote control request',
            html: this.render('tpl-remote-control-request', { text: { name: peer_name }, attrs: { downloadUrl } }),
            showDenyButton: true,
            confirmButtonText: 'Allow control',
            denyButtonText: 'Deny',
            focusConfirm: false,
            didOpen: (popup) => this.setupCredentials(popup),
            preConfirm: () => this.readCredentials(),
        });

        const sent = this.sendAnswer(peer_id, isConfirmed ? { accepted: true, ...value } : { accepted: false });
        if (isConfirmed && !sent) {
            this.notify('warning', this.t('Unable to reach the presenter, ask to send the request again'));
        }
    }

    /**
     * @param {HTMLElement} popup request dialog
     */
    setupCredentials(popup) {
        const id = popup.querySelector('#remoteControlId');
        const password = popup.querySelector('#remoteControlPassword');
        const toggle = popup.querySelector('#remoteControlPasswordToggle');

        [id, password].forEach((input) => {
            input.addEventListener('input', () => this.setInputError(popup, input, false));
            input.addEventListener('keydown', (e) => {
                if (e.key !== 'Enter' || e.isComposing) return;
                e.preventDefault();
                Swal.clickConfirm();
            });
        });
        toggle.addEventListener('click', () => {
            const show = password.type === 'password';
            password.type = show ? 'text' : 'password';
            toggle.setAttribute('aria-pressed', show);
            toggle.firstElementChild.className = show ? 'fas fa-eye-slash' : 'fas fa-eye';
        });
        id.focus();
    }

    setInputError(popup, input, hasError) {
        input.parentElement.classList.toggle('is-invalid', hasError);
        input.setAttribute('aria-invalid', hasError);
        popup.querySelector(`#${input.id}Error`).hidden = !hasError;
    }

    /**
     * @returns {object|boolean} { id, password } typed by the participant, false keeps the dialog open
     */
    readCredentials() {
        const popup = Swal.getPopup();
        const inputs = {
            id: popup.querySelector('#remoteControlId'),
            password: popup.querySelector('#remoteControlPassword'),
        };
        // RustDesk shows the ID grouped by spaces (123 456 789)
        const id = inputs.id.value.replace(/\s+/g, '');
        const password = inputs.password.value.trim();

        const invalid = [];
        if (!RemoteControl.ID_REGEX.test(id)) invalid.push(inputs.id);
        if (!RemoteControl.PASSWORD_REGEX.test(password)) invalid.push(inputs.password);
        Object.values(inputs).forEach((input) => this.setInputError(popup, input, invalid.includes(input)));
        if (invalid.length === 0) return { id, password };

        invalid[0].focus();
        return false;
    }

    /**
     * Presenter: answer of a participant, only if I asked it
     * @param {string} peer_id owner of the data channel
     * @param {object} answer { accepted, id?, password? }
     */
    async handleAnswer(peer_id, { accepted, id, password }) {
        if (!this.canAsk() || !this.asked.delete(peer_id)) return;

        const name = this.getPeerName(peer_id);
        if (accepted !== true) {
            this.notify(
                'info',
                this.t('{name} declined the remote control request').replace('{name}', () => name)
            );
            return;
        }
        if (typeof id !== 'string' || !RemoteControl.ID_REGEX.test(id)) return;
        if (typeof password !== 'string' || !RemoteControl.PASSWORD_REGEX.test(password)) return;

        const { isConfirmed } = await this.fire({
            allowOutsideClick: false,
            allowEscapeKey: false,
            title: 'Remote control',
            html: this.render('tpl-remote-control-ready', { text: { name, id: RemoteControl.formatId(id), password } }),
            showCancelButton: true,
            confirmButtonText: 'Open RustDesk',
            cancelButtonText: 'Cancel',
            didOpen: (popup) => {
                popup.querySelectorAll('[data-copy]').forEach((button) => {
                    button.addEventListener('click', async () => {
                        const copied = await this.copy(button.dataset.copy === 'id' ? id : password);
                        // Toasts wait for the dialog to close: show it on the button
                        button.firstElementChild.className = copied ? 'fas fa-check' : 'fas fa-xmark';
                        setTimeout(() => (button.firstElementChild.className = 'far fa-copy'), 1500);
                    });
                });
            },
        });
        // RustDesk on desktop ignores the password of the link: it is pasted by hand
        if (isConfirmed) {
            this.open(`rustdesk://connection/new/${encodeURIComponent(id)}?password=${encodeURIComponent(password)}`);
        }
    }
}
