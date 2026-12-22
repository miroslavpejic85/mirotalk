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
    'sendToDataChannel',
    'createChatDataChannel',
    'sendChatMessage',
    'hasOpenChatDataChannel',
    'showWaitingMessage',
    'updateWaitingMessageStatus',
    'restoreWaitingMessages',
    'deliverWaitingMessages',
    'isChatMessageAlreadyReceived',
    'handleDataChannelChat',
    'handleDataChannelChatDelete',
    'createChatMessageId',
    'normalizeChatMessageId',
    'getChatMessageElement',
    'appendMessage',
    'removeChatMessageElement',
    'isOwnSharedChatMessage',
    'applyChatMessageEdit',
    'markChatMessageEdited',
    'emitMsg',
    'thereArePeerConnections',
];

function createClient(id, name, storage = {}) {
    const { window } = new JSDOM(`${template}<div id="msgerChat"></div><textarea id="input"></textarea>`, {
        runScripts: 'outside-only',
        url: 'https://localhost',
    });
    Object.entries(storage).forEach(([key, value]) => window.localStorage.setItem(key, value));
    window.console.log = () => {};
    window.eval(`
        ${read('public/js/waitingMessages.js')}
        ${read('public/js/roomTemplate.js')}
        const CHAT_GPT_NAME = 'ChatGPT', CHAT_GPT_PEER_ID = 'ChatGPT', roomId = 'room';
        const isSpeechSynthesisSupported = true, isMobileDevice = true, showChatOnMessage = true;
        const speechInMessages = false, isChatRoomVisible = true, isChatTranslating = false;
        const className = {}, images = {}, unreadMessages = { public: 0, private: {} };
        const rightChatAvatar = '', leftChatAvatar = '', myPeerAvatar = '';
        const roomEditor = null, videoVisibility = null, screenReaderAccessibility = { announceMessage() {} };
        const hljs = { highlightAll() {} };
        let myPeerId = '${id}', myPeerName = '${name}';
        let chatMessagesId = 0, chatMessages = [], chatMessageRaw = new Map(), isChatPasteTxt = false;
        let waitingMessages = null, chatDataChannels = {}, peerConnections = {}, allPeers = {};
        let activeConversation = { type: 'public', peerName: '', peerId: '' };
        const getId = (elId) => document.getElementById(elId);
        const msgerChat = getId('msgerChat'), msgerInput = getId('input');
        const filterXSS = (s) => String(s === false ? '' : s ?? '');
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
                restoreWaitingMessages();
            },
            privateChatWith: (peerName) => (activeConversation = { type: 'private', peerName, peerId: 'x' }),
            sendChatMessage, restoreWaitingMessages, removeChatMessageElement, sendToDataChannel, isOwnSharedChatMessage,
            waiting: () => waitingMessages,
        };
    `);
    window.api.restoreWaitingMessages(); // joined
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
