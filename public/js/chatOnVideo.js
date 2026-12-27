'use strict';

/**
 * New chat messages shown for a few seconds over the video, with the chat closed:
 * who presents reads them without looking away from the camera.
 * The text of private messages is never shown, the screen may be shared or recorded.
 */
class ChatOnVideo {
    static POSITIONS = ['top', 'bottom'];
    static MAX_MESSAGES = 3;
    static DURATION = 8000;
    static FADE_OUT = 200;

    /**
     * @param {(peer: {id: string, name: string, avatar: string}) => void} onOpen a message was clicked: open its chat
     */
    constructor(onOpen) {
        this.onOpen = onOpen;
        this.position = ''; // off
        this.messages = [];
        this.container = null;
        document.addEventListener('fullscreenchange', () => this.container && this.host());
    }

    isOn() {
        return this.position !== '';
    }

    setPosition(position) {
        this.position = ChatOnVideo.POSITIONS.includes(position) ? position : '';
        if (!this.isOn()) this.clear();
        if (this.container) this.container.dataset.position = this.position;
    }

    show({ msgId = '', peer, isPrivate = false, html = '' }) {
        if (!this.isOn()) return;
        // More private messages of the same person say nothing new
        if (isPrivate) this.clear(peer.id);

        const message = { msgId, peerId: isPrivate ? peer.id : 'all', isPrivate, timer: null };
        message.el = this.createElement(peer, message, html);
        this.messages.push(message);
        this.getContainer().appendChild(message.el);
        this.messages.slice(0, -ChatOnVideo.MAX_MESSAGES).forEach((old) => this.remove(old));
        this.startTimer(message);
    }

    // The message was edited by its author
    update(msgId, html) {
        this.messages
            .filter((message) => msgId && message.msgId === msgId && !message.isPrivate)
            .forEach((message) => this.setText(message.el.querySelector('.chat-on-video-text'), html));
    }

    // The message was deleted
    delete(msgId) {
        this.messages.filter((message) => msgId && message.msgId === msgId).forEach((message) => this.remove(message));
    }

    // The messages of a chat (peer id, or 'all') that is now open, or all of them
    clear(peerId = null) {
        this.messages
            .filter((message) => peerId === null || message.peerId === peerId)
            .forEach((message) => this.remove(message));
    }

    remove(message, delay = 0) {
        clearTimeout(message.timer);
        this.messages = this.messages.filter((m) => m !== message);
        message.el.classList.add('is-leaving');
        delay ? setTimeout(() => message.el.remove(), delay) : message.el.remove();
    }

    startTimer(message) {
        clearTimeout(message.timer);
        if (!this.messages.includes(message)) return;
        message.timer = setTimeout(() => this.remove(message, ChatOnVideo.FADE_OUT), ChatOnVideo.DURATION);
    }

    createElement(peer, message, html) {
        const { isPrivate, peerId } = message;
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'chat-on-video-message notranslate';

        const name = document.createElement('span');
        name.className = 'chat-on-video-name';
        name.textContent = `${peer.name}:`;

        const text = document.createElement('span');
        text.className = 'chat-on-video-text';
        if (isPrivate) {
            text.textContent = `🔒 ${window.i18n?.t('New private message', 'toasts') || 'New private message'}`;
        } else {
            this.setText(text, html);
        }

        const content = document.createElement('span');
        content.className = 'chat-on-video-content';
        content.append(name, ' ', text);
        el.appendChild(content);
        el.onclick = (e) => {
            if (this.container.classList.contains('in-tile')) {
                e.stopPropagation(); // not a click on the tile
                document.exitFullscreen(); // the chat is not visible there
            }
            this.clear(peerId);
            this.onOpen(isPrivate ? peer : { id: 'all', name: 'all', avatar: '' });
        };
        // Still being read
        el.onmouseenter = () => clearTimeout(message.timer);
        el.onmouseleave = () => this.startTimer(message);
        return el;
    }

    setText(el, html) {
        el.textContent = ChatOnVideo.toText(html) || `🖼️ ${window.i18n?.t('Image', 'labels') || 'Image'}`;
    }

    // Plain text of a chat message. <template> content is inert: nothing is loaded or run
    static toText(html) {
        const template = document.createElement('template');
        template.innerHTML = html;
        template.content.querySelectorAll('br, p, li, pre, div, tr, td, th, h1, h2, h3, h4, h5, h6').forEach((el) => {
            el.after(' ');
        });
        return template.content.textContent.replace(/\s+/g, ' ').trim();
    }

    getContainer() {
        if (this.container) return this.container;
        this.container = document.createElement('div');
        this.container.id = 'chatOnVideo';
        this.container.className = 'chat-on-video';
        this.container.dataset.position = this.position;
        this.container.setAttribute('role', 'log');
        this.container.setAttribute('aria-live', 'polite');
        this.container.setAttribute('aria-label', 'Messages on video');
        this.host();
        return this.container;
    }

    // Only what is inside the full screen element is visible: a tile, or the whole page
    host() {
        const fullscreenElement = document.fullscreenElement;
        const isTile = !!fullscreenElement && !fullscreenElement.matches('html, video, iframe');
        this.container.classList.toggle('in-tile', isTile);
        (isTile ? fullscreenElement : document.body).appendChild(this.container);
    }
}
