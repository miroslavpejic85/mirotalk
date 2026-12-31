'use strict';

// npx mocha tests/test-chatOnVideo.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const sinon = require('sinon');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const client = read('public/js/client.js');

function extract(name) {
    const start = client.search(new RegExp(`^(async )?function ${name}\\(`, 'm'));
    assert.notEqual(start, -1, `${name} not found`);
    return client.slice(start, client.indexOf('\n}\n', start) + 3);
}

const FUNCTIONS = [
    'handleDataChannelChat',
    'isChatKeptClosed',
    'isConversationCurrentlyVisible',
    'addUnreadMessage',
    'clearUnreadMessages',
    'openChatFromVideo',
    'processMessage',
];

describe('new chat messages over the video', () => {
    let window;
    let document;
    let clock;
    let room;
    let chatOnVideo;

    const shown = () => [...document.querySelectorAll('.chat-on-video-message:not(.is-leaving)')];
    const texts = () => shown().map((el) => el.querySelector('.chat-on-video-text').textContent);
    const receive = (msg, { isPrivate = false, msg_id = 'm-1' } = {}) =>
        room.receive({ msg, msg_id, privateMsg: isPrivate, to: isPrivate ? 'Me' : 'toAll' }, 'ann');

    beforeEach(() => {
        ({ window } = new JSDOM('', { runScripts: 'outside-only' }));
        ({ document } = window);
        window.console.log = () => {};
        clock = sinon.useFakeTimers();
        Object.assign(window, { setTimeout, clearTimeout });
        window.eval(`
            ${read('public/js/chatOnVideo.js')}
            const calls = [], noop = () => {}, classList = { remove: noop };
            const chatOnVideo = new ChatOnVideo(openChatFromVideo);
            const allPeers = { ann: { peer_name: 'Ann' } }, myPeerName = 'Me', leftChatAvatar = '';
            const className = {}, chatRoomBtn = {}, msgerDraggable = { classList }, msgerCPBtn = { classList };
            const unreadMessages = { public: 0, private: {} };
            const roomModeration = null, isMobileDevice = true, speechInMessages = false;
            let showChatOnMessage = true, isChatRoomVisible = false, isChatPinned = true;
            let activeConversation = { type: 'public', peerName: '', peerId: '' };
            const filterXSS = (s) => (s ? String(s) : '');
            const isPeerChatBlocked = () => false, isChatMessageAlreadyReceived = () => false;
            const isSidePanelPinned = () => false, isOtherPanelInTheWay = () => false;
            const refreshUnreadBadges = noop, setPeerChatAvatarImgName = noop;
            const appendMessage = noop, playSound = noop, syncParticipantsPanelVisibility = noop;
            const screenReaderAccessibility = { announceMessage: noop };
            const userLog = (type, text) => calls.push(text);
            const queueSidePanel = () => calls.push('queued');
            const openPinnedParticipantsSidebar = () => calls.push('participants list');
            const showChatRoomDraggable = () => (isChatRoomVisible = true);
            const setActiveConversation = (type, peerName = '', peerId = '') => {
                activeConversation = { type, peerName, peerId };
                clearUnreadMessages(type, peerId);
            };
            ${FUNCTIONS.map(extract).join('\n')}
            window.ChatOnVideo = ChatOnVideo;
            window.room = {
                calls,
                chatOnVideo,
                unreadMessages,
                receive: handleDataChannelChat,
                open: (...conversation) => ((isChatRoomVisible = true), setActiveConversation(...conversation)),
                setAutoOpen: (on) => (showChatOnMessage = on),
                isOpen: () => isChatRoomVisible,
                conversation: () => activeConversation.peerId || activeConversation.type,
            };`);
        ({ room } = window);
        ({ chatOnVideo } = room);
    });

    afterEach(() => {
        clock.restore();
        window.close();
    });

    it('is off by default: the chat opens as before', () => {
        receive('hi');
        assert.equal(room.isOpen(), true);
        assert.deepEqual(shown(), []);
    });

    it('leaves nothing unread when switched off and the next message opens the chat', () => {
        chatOnVideo.setPosition('top');
        receive('hi');
        chatOnVideo.setPosition('');
        receive('hi again');
        assert.equal(room.isOpen(), true);
        assert.equal(room.unreadMessages.public, 0);
    });

    it('replaces both the chat opening and the notification, and still counts as unread', () => {
        chatOnVideo.setPosition('top');
        for (const autoOpen of [true, false]) {
            room.setAutoOpen(autoOpen);
            receive('hi');
        }
        assert.equal(room.isOpen(), false);
        assert.deepEqual([...room.calls], []);
        assert.deepEqual(texts(), ['hi', 'hi']);
        assert.equal(room.unreadMessages.public, 2);
        shown()[0].click();
        assert.equal(room.isOpen(), true);
        assert.equal(room.conversation(), 'public');
        assert.equal(room.unreadMessages.public, 0);
        assert.deepEqual(shown(), []);
    });

    it('shows a message only when its conversation is not the one on screen', () => {
        chatOnVideo.setPosition('bottom');
        room.open('public');
        receive('read in the chat');
        assert.deepEqual(texts(), []);
        room.open('private', 'Bob', 'bob');
        receive('from another chat');
        assert.deepEqual(texts(), ['from another chat']);
    });

    it('never shows the text of private messages, and one notice for each sender', () => {
        chatOnVideo.setPosition('top');
        receive('for everyone', { msg_id: 'm-0' });
        receive('my secret', { isPrivate: true });
        receive('another secret', { isPrivate: true, msg_id: 'm-2' });
        chatOnVideo.update('m-2', 'edited secret');
        assert.deepEqual(texts(), ['for everyone', '🔒 New private message']);
        assert.equal(document.body.textContent.includes('secret'), false);
        shown()[1].click();
        assert.equal(room.conversation(), 'ann');
        assert.equal(room.unreadMessages.private.ann, 0);
        assert.deepEqual(texts(), ['for everyone']);
        assert.equal(room.unreadMessages.public, 1, 'not read yet');
    });

    it('does not open the participants list over the chat for a private message', () => {
        room.open('public');
        receive('psst', { isPrivate: true });
        assert.deepEqual([...room.calls], ['participants list']);
        chatOnVideo.setPosition('top');
        receive('psst', { isPrivate: true });
        assert.deepEqual([...room.calls], ['participants list']);
        assert.equal(shown().length, 1);
    });

    it('keeps the last messages, each one for a few seconds unless it is being read', () => {
        const { DURATION, FADE_OUT, MAX_MESSAGES } = window.ChatOnVideo;
        chatOnVideo.setPosition('top');
        for (let i = 0; i <= MAX_MESSAGES; i++) receive(`m${i}`);
        assert.deepEqual(texts(), ['m1', 'm2', 'm3']);
        shown()[0].onmouseenter();
        clock.tick(DURATION + FADE_OUT);
        assert.deepEqual(texts(), ['m1']);
        shown()[0].onmouseleave();
        clock.tick(DURATION + FADE_OUT);
        assert.equal(document.querySelectorAll('.chat-on-video-message').length, 0);
    });

    it('follows edits, deletes, the opened conversation and the switch off', () => {
        chatOnVideo.setPosition('top');
        receive('a', { msg_id: 'a' });
        receive('b', { msg_id: 'b' });
        chatOnVideo.update('a', 'fixed');
        chatOnVideo.delete('b');
        assert.deepEqual(texts(), ['fixed']);
        room.open('private', 'Ann', 'ann');
        assert.deepEqual(texts(), ['fixed'], 'the private chat was opened, not the public one');
        room.open('public');
        assert.deepEqual(texts(), []);
        chatOnVideo.show({ peer: { id: 'ann', name: 'Ann' }, html: 'c' });
        chatOnVideo.setPosition('');
        assert.deepEqual(texts(), []);
    });

    it('shows plain text only, whatever the message and the name contain', () => {
        chatOnVideo.setPosition('top');
        const show = (html, name = 'Ann') => chatOnVideo.show({ peer: { id: 'ann', name }, html });
        show('<h1>Agenda</h1><ul><li>intro</li><li>demo</li></ul>');
        show('<img src="https://example.com/cat.gif">', '<img src=x onerror=alert(1)>');
        assert.deepEqual(texts(), ['Agenda intro demo', '🖼️ Image']);
        assert.equal(document.querySelectorAll('#chatOnVideo :is(img, h1, li)').length, 0);
    });

    it('moves into the full screen tile, and leaves it to open the chat', () => {
        const tile = document.body.appendChild(document.createElement('div'));
        const exits = [];
        const setFullscreen = (value) => {
            Object.defineProperty(document, 'fullscreenElement', { value, configurable: true });
            document.dispatchEvent(new window.Event('fullscreenchange'));
        };
        document.exitFullscreen = () => (exits.push(true), setFullscreen(null));
        chatOnVideo.setPosition('top');
        receive('hi');
        const container = document.getElementById('chatOnVideo');
        setFullscreen(document.documentElement);
        assert.equal(container.parentElement, document.body);
        setFullscreen(tile);
        assert.equal(container.parentElement, tile);
        shown()[0].click();
        assert.equal(exits.length, 1);
        assert.equal(container.parentElement, document.body);
        assert.equal(room.isOpen(), true);
    });
});
