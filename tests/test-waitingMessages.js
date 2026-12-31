'use strict';

// npx mocha tests/test-waitingMessages.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const client = read('public/js/client.js');
const template = read('public/views/client.html').match(
    /<template id="tpl-msger-chat-message">[\s\S]*?<\/template>/
)[0];

function extractFunction(name) {
    const start = client.search(new RegExp(`^(async )?function ${name}\\(`, 'm'));
    assert.notEqual(start, -1, `${name} not found`);
    return client.slice(start, client.indexOf('\n}\n', start) + 3);
}

const FUNCTIONS = [
    'isChatKeptClosed',
    'sendToDataChannel',
    'createChatDataChannel',
    'sendChatMessage',
    'getChatModerationRule',
    'isPeerChatBlocked',
    'hasOpenChatDataChannel',
    'showWaitingMessage',
    'updateWaitingMessageStatus',
    'restoreChat',
    'restoreChatHistory',
    'restoreChatMessage',
    'saveChatHistory',
    'getChatMessageEntry',
    'setChatMessageAuthor',
    'applyReactionToElement',
    'deliverWaitingMessages',
    'isChatMessageAlreadyReceived',
    'handleDataChannelChat',
    'handleDataChannelChatDelete',
    'createChatMessageId',
    'normalizeChatMessageId',
    'getChatMessageElement',
    'getSelfLabel',
    'appendMessage',
    'removeChatMessageElement',
    'isOwnSharedChatMessage',
    'canDeleteSharedChatMessage',
    'isChatMessageOnlyMine',
    'canDeleteChatMessage',
    'updateChatDeleteButtons',
    'applyChatMessageEdit',
    'markChatMessageEdited',
    'emitMsg',
    'thereArePeerConnections',
];

function createClient(id, name, storage = {}, tab = {}, { callId = 'call-1', isReload = false } = {}) {
    const { window } = new JSDOM(`${template}<div id="msgerChat"></div><textarea id="input"></textarea>`, {
        runScripts: 'outside-only',
        url: 'https://localhost',
    });
    Object.entries(storage).forEach(([key, value]) => window.localStorage.setItem(key, value));
    Object.entries(tab).forEach(([key, value]) => window.sessionStorage.setItem(key, value));
    window.performance.getEntriesByType = () => [{ type: isReload ? 'reload' : 'navigate' }];
    window.console.log = () => {};
    window.eval(`
        ${read('public/js/waitingMessages.js')}
        ${read('public/js/chatHistory.js')}
        ${read('public/js/roomTemplate.js')}
        const CHAT_GPT_NAME = 'ChatGPT', CHAT_GPT_PEER_ID = 'ChatGPT', roomId = 'room';
        const isSpeechSynthesisSupported = true, isMobileDevice = true, showChatOnMessage = true;
        const setTippy = () => {};
        const speechInMessages = false, isChatRoomVisible = true, isChatTranslating = false;
        const chatOnVideo = { isOn: () => false, update() {}, delete() {} };
        const className = {}, images = {}, unreadMessages = { public: 0, private: {} };
        const rightChatAvatar = '', leftChatAvatar = '', myPeerAvatar = '';
        const roomModeration = null, peerTransport = null, dataChannelRules = {}, roomEditor = null, videoVisibility = null, screenReaderAccessibility = { announceMessage() {} };
        const hljs = { highlightAll() {} };
        let myPeerId = '${id}', myPeerName = '${name}';
        let chatMessagesId = 0, chatMessages = [], chatMessageRaw = new Map(), isChatPasteTxt = false;
        let waitingMessages = null, chatHistory = null, isRestoringChat = false, chatDataChannels = {}, peerConnections = {}, allPeers = {};
        let activeConversation = { type: 'public', peerName: '', peerId: '' };
        const getId = (elId) => document.getElementById(elId);
        const isPresenter = false;
        const msgerChat = getId('msgerChat'), msgerInput = getId('input');
        const filterXSS = (s) => String(s === false ? '' : s ?? '');
        const streamMessage = (el, s) => (el.innerHTML = 'streaming ' + s);
        const processMessage = (s) => s, checkMsg = (s) => s, getFormatDate = () => '12:00';
        const isValidAvatarURL = () => false, getChatImageOnlyUrl = () => '', escapeJsString = (s) => s;
        const isChatGPTConversationActive = () => false, isConversationCurrentlyVisible = () => true;
        const translateChatInput = async () => true, cleanMessageInput = () => (msgerInput.value = '');
        const filterMessagesByConversation = () => {}, refreshMessageGrouping = () => {};
        const toggleMsgerEmptyNotice = () => {}, setPeerChatAvatarImgName = () => {}, playSound = () => {};
        window.notices = [];
        const userLog = (type, text) => window.notices.push(text);
        ${FUNCTIONS.map(extractFunction).join('\n')}
        window.api = {
            connect(peerId, peerName, channel) {
                allPeers[peerId] = { peer_name: peerName };
                peerConnections[peerId] = { createDataChannel: () => channel };
                createChatDataChannel(peerId);
            },
            disconnect(peerId) {
                [allPeers, peerConnections, chatDataChannels].forEach((map) => delete map[peerId]);
            },
            receive(peerId, data) {
                const message = JSON.parse(data);
                if (message.type === 'chat') handleDataChannelChat(message, peerId);
                if (message.type === 'chatDelete') handleDataChannelChatDelete(message, peerId);
            },
            reconnectAs(newId) {
                myPeerId = newId;
                restoreChat('call-2');
            },
            privateChatWith: (peerName) => (activeConversation = { type: 'private', peerName, peerId: 'x' }),
            sendChatMessage, restoreChat, appendMessage, applyChatMessageEdit, applyReactionToElement, removeChatMessageElement, sendToDataChannel, isOwnSharedChatMessage,
            waiting: () => waitingMessages,
            history: () => chatHistory,
            messages: () => chatMessages,
        };
    `);
    window.api.restoreChat(callId); // joined
    const items = () => [...window.document.querySelectorAll('.msg')];
    return {
        id,
        name,
        api: window.api,
        notices: window.notices,
        items,
        input: window.document.getElementById('input'),
        texts: () => items().map((el) => el.querySelector('.msg-text > span').textContent),
        badges: () => items().map((el) => el.querySelector('.msg-waiting-badge')?.textContent),
        storage: () => ({ ...window.localStorage }),
        tab: () => ({ ...window.sessionStorage }),
        window,
        write(text) {
            this.input.value = text;
            return window.api.sendChatMessage();
        },
    };
}

function connect(a, b) {
    const channelTo = (from, to) => ({ readyState: 'connecting', send: (data) => to.api.receive(from.id, data) });
    const channels = [channelTo(a, b), channelTo(b, a)];
    a.api.connect(b.id, b.name, channels[0]);
    b.api.connect(a.id, a.name, channels[1]);
    return () =>
        channels.forEach((channel) => {
            channel.readyState = 'open';
            channel.onopen();
        });
}

const join = (a, b) => connect(a, b)();

describe('chat messages written while alone in the room', () => {
    let host;
    let alice;

    beforeEach(() => {
        host = createClient('host-1', 'Host');
        alice = createClient('alice-1', 'Alice');
    });

    it('waits, then reaches each person who joins once and in order', async () => {
        await host.write('Agenda');
        await host.write('Bring slides');
        assert.deepEqual(host.badges(), ['Waiting for people to join', 'Waiting for people to join']);

        const bob = createClient('bob-1', 'Bob');
        join(host, alice);
        join(host, bob);

        assert.deepEqual(alice.texts(), ['Agenda', 'Bring slides']);
        assert.deepEqual(bob.texts(), ['Agenda', 'Bring slides']);
        assert.equal(host.badges()[0], 'Shared with everyone who joins');
    });

    it('also waits while the first person is still connecting, and is sent normally afterwards', async () => {
        const open = connect(host, alice);
        await host.write('Agenda');
        assert.deepEqual(alice.texts(), []);
        open();
        await host.write('Hello');
        assert.deepEqual(alice.texts(), ['Agenda', 'Hello']);
        assert.deepEqual(host.badges(), ['Shared with everyone who joins', undefined]);
        assert.equal(host.api.waiting().list().length, 1);
    });

    it('survives a page reload: no duplicates, and the author can still update and delete it', async () => {
        await host.write('Agenda');
        join(host, alice);
        const [message] = host.api.waiting().list();
        host.api.waiting().update(message.id, { msg: 'Agenda v2' });
        alice.api.disconnect('host-1');

        const reloaded = createClient('host-2', 'Host', host.storage());
        assert.deepEqual(reloaded.texts(), ['Agenda v2']);
        join(reloaded, alice);
        assert.deepEqual(alice.texts(), ['Agenda v2']);

        await reloaded.api.sendToDataChannel({ type: 'chatDelete', msg_id: message.id });
        assert.deepEqual(alice.texts(), []);
    });

    it('survives a reconnection without reload: shown once and still owned by the author', async () => {
        await host.write('Agenda');
        host.api.reconnectAs('host-2');
        assert.deepEqual(host.texts(), ['Agenda']);
        const { fromId, msgId } = host.items()[0].dataset;
        assert.equal(host.api.isOwnSharedChatMessage(fromId, msgId), true);
    });

    it('cannot be taken over by another peer reusing its id', async () => {
        await host.write('Agenda');
        join(host, alice);
        const mallory = createClient('mallory-1', 'Host');
        join(mallory, alice);
        const msg_id = alice.items()[0].dataset.msgId;
        await mallory.api.sendToDataChannel({ type: 'chat', msg_id, msg: 'Fake', to: 'toAll', privateMsg: false });
        assert.deepEqual(alice.texts(), ['Agenda']);
        assert.equal(alice.items()[0].dataset.fromId, 'host-1');
    });

    it('is restored under a new name, but not for other participants of the browser nor once expired', async () => {
        await host.write('Agenda');
        host.api.waiting().rename('Boss');
        assert.deepEqual(createClient('host-2', 'Boss', host.storage()).texts(), ['Agenda']);
        assert.deepEqual(createClient('guest-1', 'Host', host.storage()).texts(), []);

        const [key, value] = Object.entries(host.storage())[0];
        const [message] = JSON.parse(value);
        message.createdAt -= 25 * 60 * 60 * 1000;
        const nextDay = createClient('host-3', 'Boss', { [key]: JSON.stringify([message]) });
        assert.deepEqual(nextDay.texts(), []);
        assert.deepEqual(nextDay.storage(), {});
    });

    it('is not delivered once deleted', async () => {
        await host.write('Agenda');
        host.api.removeChatMessageElement(host.items()[0]);
        join(host, alice);
        assert.deepEqual(alice.texts(), []);
        assert.deepEqual(host.storage(), {});
    });

    it('keeps the text of a private message with nobody to receive it', async () => {
        host.api.privateChatWith('Alice');
        await host.write('Private');
        assert.equal(host.input.value, 'Private');
        assert.deepEqual(host.texts(), []);
        assert.deepEqual([...host.notices], ["Can't send message, no participants in the room"]);
    });
});

describe('chat after a page reload', () => {
    const GIF = '<img src="https://example.com/a.gif" width="200px">';
    const LINK = '<a href="https://example.com/" target="_blank">https://example.com/</a>';
    let alice;

    const reload = (client, id, options, name = client.name) =>
        createClient(id, name, client.storage(), client.tab(), options);
    const receive = (client, msg, msgId, privateMsg = false) =>
        client.api.appendMessage('Bob', '', 'left', msg, privateMsg, msgId, 'Bob', 'bob-1');
    const contents = (client) => client.items().map((el) => el.querySelector('.msg-text > span').innerHTML);

    beforeEach(() => {
        alice = createClient('alice-1', 'Alice');
    });

    it('shows public, private and AI messages again, with their time, edits and reactions', () => {
        receive(alice, 'Hello', 'm-1');
        receive(alice, LINK, 'm-2', true);
        receive(alice, GIF, 'm-3');
        alice.api.appendMessage('ChatGPT', '', 'left', 'Answer', true, null, 'Alice');
        alice.api.applyChatMessageEdit(alice.items()[0], 'Hello all');
        alice.api.applyReactionToElement(alice.items()[0], 'x', 'Carl');
        const { ts } = alice.items()[0].querySelector('.msg-time').dataset;

        const back = reload(alice, 'alice-2');
        assert.deepEqual(contents(back), ['Hello all', LINK, GIF, 'Answer']);
        const [first, second] = back.items();
        assert.equal(first.querySelector('.msg-time').dataset.ts, ts);
        assert.ok(first.querySelector('.msg-edited-badge'));
        assert.equal(first.querySelector('.reaction-badge').dataset.peers, 'Carl');
        assert.equal(first.dataset.fromId, 'bob-1'); // Bob can still edit or delete it
        assert.equal(second.dataset.chatType, 'private');
        assert.equal(second.dataset.chatPeer, 'Bob');
        assert.deepEqual(contents(reload(back, 'alice-3')), ['Hello all', LINK, GIF, 'Answer']);
    });

    it('is shown in another call only after a page reload, and never to someone else using the tab', () => {
        receive(alice, 'Hello', 'm-1');
        assert.deepEqual(reload(alice, 'carl-1', {}, 'Carl').texts(), []);

        const reloadedAlone = reload(alice, 'alice-2', { callId: 'call-2', isReload: true });
        assert.deepEqual(reloadedAlone.texts(), ['Hello']);

        const nextCall = reload(reloadedAlone, 'alice-3', { callId: 'call-3' });
        assert.deepEqual(nextCall.texts(), []);
        assert.deepEqual(nextCall.tab(), {});
    });

    it('follows the new call after a reconnection, and my new name', () => {
        receive(alice, 'Hello', 'm-1');
        alice.api.reconnectAs('alice-2');
        assert.deepEqual(alice.texts(), ['Hello']);
        alice.api.history().rename('Ali', alice.api.messages());
        assert.deepEqual(reload(alice, 'alice-3', { callId: 'call-2' }, 'Ali').texts(), ['Hello']);
        assert.deepEqual(reload(alice, 'alice-3', { callId: 'call-2' }).texts(), []);
    });

    it('does not bring back deleted messages', () => {
        receive(alice, 'Hello', 'm-1');
        alice.api.removeChatMessageElement(alice.items()[0]);
        assert.deepEqual(alice.tab(), {});
    });

    it('keeps my waiting messages in place and not twice, for me and for who already has them', async () => {
        const host = createClient('host-1', 'Host');
        await host.write('Agenda');
        join(host, alice);
        receive(host, 'Thanks', 'm-1');

        const hostBack = reload(host, 'host-2');
        assert.deepEqual(hostBack.texts(), ['Agenda', 'Thanks']);
        assert.deepEqual(hostBack.badges(), ['Shared with everyone who joins', undefined]);
        assert.equal(hostBack.items()[0].dataset.fromId, 'host-2');

        const aliceBack = reload(alice, 'alice-2');
        join(hostBack, aliceBack);
        assert.deepEqual(aliceBack.texts(), ['Agenda']);
        assert.equal(aliceBack.items()[0].dataset.fromId, 'host-2');
    });

    it('keeps only the newest messages, and fewer when the storage is full', () => {
        const store = alice.api.history();
        const messages = Array.from({ length: 205 }, (_, i) => ({ msg: `m${i}`, ts: i }));
        store.save(messages);
        assert.equal(store.load().length, 200);
        assert.equal(store.load().at(-1).msg, 'm204');

        const { setItem } = alice.window.Storage.prototype;
        alice.window.Storage.prototype.setItem = function (key, value) {
            if (value.length > 2000) throw new Error('QuotaExceededError');
            setItem.call(this, key, value);
        };
        store.save(messages);
        const fewer = store.load();
        assert.ok(fewer.length > 0 && fewer.length < 200);
        assert.equal(fewer.at(-1).msg, 'm204');
    });
});
