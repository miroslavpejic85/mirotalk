'use strict';

// npx mocha tests/test-chatMessageActions.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const client = read('public/js/client.js');

function extractFunction(name) {
    const start = client.search(new RegExp(`^function ${name}\\(`, 'm'));
    assert.notEqual(start, -1, `${name} not found`);
    const end = client.indexOf('\n}\n', start);
    return client.slice(start, end + 3);
}

const GIF_URL = 'https://static.klipy.com/ii/abc/funny.webp';

function setup() {
    const html = read('public/views/client.html');
    const tpl = html.match(/<template id="tpl-msger-chat-message">[\s\S]*?<\/template>/)[0];
    const dom = new JSDOM(`<!doctype html><html><body>${tpl}<div id="msgerChat"></div></body></html>`);
    const { window } = dom;
    // jsdom has no layout, so it lacks innerText
    Object.defineProperty(window.HTMLElement.prototype, 'innerText', {
        get() {
            return this.textContent;
        },
    });
    const copied = [];
    const spoken = [];
    const context = vm.createContext({
        window,
        document: window.document,
        URL,
        Date,
        Number,
        filterXSS: (s) => s,
        hljs: { highlightAll() {} },
        images: {},
        className: { trash: 'trash', edit: 'edit', copy: 'copy', speech: 'speech' },
        copyTextToClipboard: async (text) => (copied.push(text), true),
        msgPopup() {},
        speechMessage: (newMsg, from, msg) => spoken.push(msg),
    });
    vm.runInContext(
        `const CHAT_GPT_NAME = 'ChatGPT';
        const myPeerId = 'me';
        const isPresenter = false;
        const waitingMessages = null;
        const isSpeechSynthesisSupported = true;
        const speechUtterances = new Map();
        const isMobileDevice = true;
        const msgerChat = document.getElementById('msgerChat');
        let chatMessagesId = 0;
        let chatMessages = [];
        const getId = (id) => document.getElementById(id);
        const getFormatDate = () => '12:00:00';
        const isValidAvatarURL = () => false;
        const normalizeChatMessageId = (id) => id || '';
        const saveChatHistory = () => {};
        const isRestoringChat = false;
        const escapeJsString = (s) => s;
        const processMessage = (s) => s;
        const streamMessage = (el, s) => (el.innerHTML = s);
        const filterMessagesByConversation = () => {};
        const refreshMessageGrouping = () => {};
        const toggleMsgerEmptyNotice = () => {};
        ${read('public/js/roomTemplate.js')}
        ${[
            'getSelfLabel',
            'appendMessage',
            'copyToClipboard',
            'getChatImageOnlyUrl',
            'speechElementText',
            'isValidHttpURL',
            'isOwnSharedChatMessage',
            'isChatMessageOnlyMine',
            'canDeleteChatMessage',
            'canDeleteSharedChatMessage',
            'updateChatDeleteButtons',
        ]
            .map(extractFunction)
            .join('\n')}
        this.api = { appendMessage, copyToClipboard, speechElementText };`,
        context
    );
    const buttons = (n) =>
        [...window.document.querySelectorAll(`#msg-${n} button[id^="msg-"]`)]
            .filter((b) => b.style.display !== 'none')
            .map((b) => b.id.split('-')[1]);
    return { ...context.api, window, buttons, copied, spoken };
}

describe('chat message actions', () => {
    it('shows the translated (You) next to my name only', () => {
        const { appendMessage, window } = setup();
        window.i18n = { t: (text) => (text === '(You)' ? '(Tu)' : text) };
        appendMessage('Ann', '', 'right', 'hello', false, 'me_1', '', 'me');
        appendMessage('Bob', '', 'left', 'hi', false, 'bob_1', '', 'bob');
        const names = [...window.document.querySelectorAll('.msg-info-name')].map((el) => el.textContent);
        assert.deepEqual(names, ['Ann (Tu)', 'Bob']);
    });

    it('hides Speech and Edit for image/GIF messages but keeps Copy (copies the URL)', async () => {
        const { appendMessage, copyToClipboard, speechElementText, buttons, copied, spoken } = setup();
        appendMessage('Me', '', 'right', `<img src="${GIF_URL}" width="200px">`, false, 'me_1', '', 'me');
        appendMessage('Me', '', 'right', 'hello there', false, 'me_2', '', 'me');

        assert.deepEqual(buttons(0), ['delete', 'copy', 'reaction']);
        assert.deepEqual(buttons(1), ['delete', 'edit', 'copy', 'reaction', 'speech']);

        copyToClipboard('message-0');
        copyToClipboard('message-1');
        await new Promise((r) => setImmediate(r));
        assert.deepEqual(copied, [GIF_URL, 'hello there']);

        speechElementText(false, 'Me', 'message-0');
        speechElementText(false, 'Me', 'message-1');
        assert.deepEqual(spoken, ['hello there']);
    });

    it('hides Speech for image messages in the ChatGPT chat', () => {
        const { appendMessage, buttons } = setup();
        appendMessage('Me', '', 'right', `<img src="${GIF_URL}">`, true, null, 'ChatGPT');
        appendMessage('ChatGPT', '', 'left', 'Hi, how can I help?', true, null, 'Me');
        assert.deepEqual(buttons(0), ['delete', 'copy', 'reaction']);
        assert.deepEqual(buttons(1), ['delete', 'copy', 'reaction', 'speech']);
    });

    describe('delete for everyone', () => {
        const HOST = 'host';

        // A host and two guests, connected through their data channels
        function setupRoom() {
            const clients = {};
            const allPeers = Object.fromEntries(
                [HOST, 'ann', 'bob'].map((id) => [id, { peer_name: id, peer_presenter: id === HOST }])
            );
            for (const id of Object.keys(allPeers)) {
                const { window } = new JSDOM('<div id="msgerChat"></div>');
                const chat = window.document.getElementById('msgerChat');
                const state = { dialog: null, whileOpen() {} };
                const context = vm.createContext({
                    CHAT_GPT_NAME: 'ChatGPT',
                    allPeers,
                    myPeerId: id,
                    isPresenter: id === HOST,
                    msgerChat: chat,
                    getId: (elId) => window.document.getElementById(elId),
                    unreadMessages: { public: 2, private: {} },
                    isConversationCurrentlyVisible: () => false,
                    refreshUnreadBadges() {},
                    refreshMessageGrouping() {},
                    toggleMsgerEmptyNotice() {},
                    saveChatHistory() {},
                    playSound() {},
                    waitingMessages: null,
                    chatMessages: [],
                    chatMessageRaw: new Map(),
                    chatOnVideo: { delete() {} },
                    images: {},
                    swBg: '',
                    Swal: {
                        fire: async (options) => {
                            state.dialog = options.text;
                            state.whileOpen();
                            return { isConfirmed: true };
                        },
                    },
                    sendToDataChannel: (data) =>
                        Object.keys(clients)
                            .filter((peerId) => peerId !== id)
                            .forEach((peerId) => clients[peerId].context.handleDataChannelChatDelete(data, id)),
                });
                vm.runInContext(
                    [
                        'deleteMessage',
                        'removeChatMessageElement',
                        'handleDataChannelChatDelete',
                        'isOwnSharedChatMessage',
                        'isChatMessageOnlyMine',
                        'canDeleteChatMessage',
                        'canDeleteSharedChatMessage',
                        'updateChatDeleteButtons',
                    ]
                        .map(extractFunction)
                        .join('\n'),
                    context
                );
                clients[id] = { chat, context, state };
            }
            const show = (id, from, type = 'public', chatPeer = '') => {
                const side = from === id ? 'right' : 'left';
                clients[id].chat.innerHTML =
                    `<div id="msg-0" class="msg ${side}-msg" data-msg-id="m-1" data-from-id="${from}" data-chat-type="${type}" data-chat-peer="${chatPeer}"><button id="msg-delete-0"></button></div>`;
                clients[id].context.updateChatDeleteButtons();
            };
            const post = (from, to = Object.keys(clients)) => {
                const type = to.length === 3 ? 'public' : 'private';
                to.forEach((id) => show(id, from, type));
            };
            const remove = async (id) => {
                clients[id].context.deleteMessage('msg-0');
                await new Promise((r) => setImmediate(r));
                return clients[id].state.dialog;
            };
            const hasBin = (id) => clients[id].chat.querySelector('button').style.display !== 'none';
            const left = () => Object.keys(clients).filter((id) => clients[id].chat.children.length);
            return { clients, show, post, remove, hasBin, left };
        }

        const FOR_EVERYONE = 'Delete this message for everyone?';

        it('lets guests delete only their own messages', async () => {
            const { clients, post, remove, hasBin, left } = setupRoom();
            post('ann');
            assert.deepEqual([HOST, 'ann', 'bob'].map(hasBin), [true, true, false]);
            assert.equal(await remove('bob'), null);

            // Not even with a forged request
            clients.bob.context.sendToDataChannel({ type: 'chatDelete', msg_id: 'm-1', fromId: 'ann' });
            assert.deepEqual(left(), [HOST, 'ann', 'bob']);

            assert.equal(await remove('ann'), FOR_EVERYONE);
            assert.deepEqual(left(), []);
        });

        it('lets the host delete the messages of the others', async () => {
            const { clients, post, remove, left } = setupRoom();
            post('ann');
            assert.equal(await remove(HOST), FOR_EVERYONE);
            assert.deepEqual(left(), []);
            // The message was never unread for its author
            assert.equal(clients.ann.context.unreadMessages.public, 2);
            assert.equal(clients.bob.context.unreadMessages.public, 1);
        });

        it('lets the host delete a private message received from a guest, for both', async () => {
            const { post, remove, left } = setupRoom();
            post('ann', [HOST, 'ann']);
            assert.equal(await remove(HOST), FOR_EVERYONE);
            assert.deepEqual(left(), []);
        });

        it('lets the host delete own messages sent before a page reload', async () => {
            const { post, remove, left } = setupRoom();
            post('host-before-reload');
            assert.equal(await remove(HOST), FOR_EVERYONE);
            assert.deepEqual(left(), []);
        });

        it('hides the bin of guest messages sent before a page reload, instead of deleting them only locally', async () => {
            const { post, remove, hasBin, left } = setupRoom();
            post('ann-before-reload');
            assert.equal(hasBin('ann'), false);
            assert.equal(await remove('ann'), null);
            assert.deepEqual(left(), [HOST, 'ann', 'bob']);
        });

        it('follows a role change, also while the dialog is open', async () => {
            const { clients, post, remove, hasBin, left } = setupRoom();
            post('ann');
            const { context, state } = clients[HOST];
            state.whileOpen = () => (context.isPresenter = false);
            assert.equal(await remove(HOST), FOR_EVERYONE);
            assert.deepEqual(left(), [HOST, 'ann', 'bob']);

            context.updateChatDeleteButtons();
            assert.equal(hasBin(HOST), false);
        });

        it('deletes for everyone a message delivered while the dialog is open', async () => {
            const { clients, post, remove, left } = setupRoom();
            const waiting = { delivered: false };
            clients.ann.context.waitingMessages = { get: () => waiting, remove() {} };
            post('ann');
            clients.ann.state.whileOpen = () => (waiting.delivered = true);
            assert.equal(await remove('ann'), 'Delete this message?');
            assert.deepEqual(left(), []);
        });

        it('deletes ChatGPT messages without telling the others', async () => {
            const { clients, show, remove, left } = setupRoom();
            let sent = 0;
            clients.bob.context.sendToDataChannel = () => sent++;
            show('bob', '', 'private', 'ChatGPT');
            assert.equal(await remove('bob'), 'Delete this message?');
            assert.deepEqual(left(), []);
            assert.equal(sent, 0);
        });

        it('has no bin on file notices, which are not shared messages', () => {
            const { show, hasBin } = setupRoom();
            show(HOST, '');
            assert.equal(hasBin(HOST), false);
        });
    });

    describe('stop reading aloud', () => {
        function setupSpeech() {
            const { window } = new JSDOM(`<div id="msgerChat">
                <button id="msg-speech-0" class="speech"></button><span id="message-0">A long answer</span>
                <button id="msg-speech-1" class="speech"></button><span id="message-1">hello</span>
            </div><button id="msgerStopSpeakingBtn" class="hidden"></button>`);
            Object.defineProperty(window.HTMLElement.prototype, 'innerText', {
                get() {
                    return this.textContent;
                },
            });
            const { document } = window;
            const queue = [];
            const track = { enabled: true };
            const context = vm.createContext({
                document,
                msgerChat: document.getElementById('msgerChat'),
                msgerStopSpeakingBtn: document.getElementById('msgerStopSpeakingBtn'),
                getId: (id) => document.getElementById(id),
                className: { speech: 'speech', speechStop: 'stop' },
                setTippy() {},
                setInterval: () => 0,
                clearInterval() {},
                localAudioMediaStream: null,
                getAudioTrack: () => track,
                myAudioStatus: true,
                SpeechSynthesisUtterance: class {},
                window: {
                    speechSynthesis: {
                        speak: (speech) => queue.push(speech),
                        // Browsers report canceled speech later, through onerror
                        cancel: () => queue.splice(0).forEach((speech) => setImmediate(() => speech.onerror())),
                    },
                },
            });
            const functions = [
                'speechMessage',
                'speak',
                'stopSpeaking',
                'updateSpeechControls',
                'onSpeechDone',
                'setMicSilenced',
                'speechElementText',
            ];
            vm.runInContext(
                `const speechUtterances = new Map(); let speechWatchdog = null;
                ${functions.map(extractFunction).join('\n')}
                this.api = { ${functions.join(', ')} };`,
                context
            );
            const state = () => ({
                stopShown: !document.getElementById('msgerStopSpeakingBtn').classList.contains('hidden'),
                icons: [0, 1].map((n) => document.getElementById(`msg-speech-${n}`).className),
                queued: queue.length,
                micOn: track.enabled,
            });
            return { ...context.api, queue, state };
        }
        const idle = { stopShown: false, icons: ['speech', 'speech'], queued: 0, micOn: true };

        it('stops the current and queued messages at once, then reads new ones normally', async () => {
            const { speechMessage, stopSpeaking, queue, state } = setupSpeech();
            speechMessage(true, 'ChatGPT', 'A long answer', 'message-0');
            speechMessage(true, 'Bob', 'hello', 'message-1');
            assert.deepEqual(state(), { stopShown: true, icons: ['stop', 'stop'], queued: 2, micOn: false });

            stopSpeaking();
            assert.deepEqual(state(), idle);

            // The late events of the canceled speech must not end the new one (mic open while reading)
            speechMessage(true, 'Bob', 'hello', 'message-1');
            await new Promise((r) => setTimeout(r, 5));
            assert.deepEqual(state(), { stopShown: true, icons: ['speech', 'stop'], queued: 1, micOn: false });

            queue.shift().onend();
            assert.deepEqual(state(), idle);
        });

        it('stops from the Speech button of the message being read', () => {
            const { speechElementText, state } = setupSpeech();
            speechElementText(false, 'Bob', 'message-0');
            assert.deepEqual(state(), { stopShown: true, icons: ['stop', 'speech'], queued: 1, micOn: false });
            speechElementText(false, 'Bob', 'message-0');
            assert.deepEqual(state(), idle);
        });
    });

    it('turns only real addresses into links, not text like "Agenda: intro"', () => {
        const { window } = new JSDOM('', { runScripts: 'outside-only' });
        window.console.log = () => {};
        window.eval(`
            const filterXSS = (s) => s, isHtml = () => false, getLineBreaks = () => 0;
            const isChatMarkdownOn = false, isChatPasteTxt = false;
            ${['checkMsg', 'isValidHttpURL', 'isImageURL', 'getImage', 'getLink'].map(extractFunction).join('\n')}
            window.checkMsg = checkMsg;`);

        for (const text of ['Agenda: 1. intro', 'note:https://a.com', 'https://a.com/x see this', 'https:']) {
            assert.equal(window.checkMsg(text), text);
        }
        for (const url of ['https://a.com/x', 'HTTP://localhost:3000/a?b=c', 'mailto:me@a.com', 'tel:+39123']) {
            assert.match(window.checkMsg(url), /^<a href=/);
        }
        assert.match(window.checkMsg(GIF_URL), /^<img src=/);
    });

    it('shows < and > as typed in pasted lines and Markdown code', () => {
        const { window } = new JSDOM('', { runScripts: 'outside-only' });
        window.console.log = () => {};
        window.eval(`
            const filterXSS = (s) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const isHtml = () => false, isValidHttpURL = () => false;
            const getLineBreaks = (s) => s.split('\\n').length - 1;
            var isChatMarkdownOn = false, isChatPasteTxt = false;
            ${['checkMsg', 'unescapeTags', 'getPre'].map(extractFunction).join('\n')}
            window.checkMsg = checkMsg;`);
        const code = 'if (a < 2 && b > 1) {\n  List<String> x;\n}';

        const pre = window.document.createElement('div');
        pre.innerHTML = window.checkMsg(code);
        assert.equal(pre.firstChild.tagName, 'PRE');
        assert.equal(pre.textContent, code);

        const tokens = ['code', 'codespan', 'text'].map((type) => ({ type, text: 'a &lt; b' }));
        window.marked = { parse: (text, options) => (tokens.forEach((token) => options?.walkTokens(token)), text) };
        window.isChatMarkdownOn = true;
        assert.equal(window.checkMsg('a < b'), 'a &lt; b');
        assert.deepEqual(
            tokens.map(({ text }) => text),
            ['a < b', 'a < b', 'a &lt; b']
        );
    });

    it('replaces emoji shortcuts but keeps plain text like "Agenda:Demo"', () => {
        const source = [
            client.match(/^const chatInputEmoji = \{[\s\S]*?^\};/m)[0],
            extractFunction('escapeSpecialChars'),
            extractFunction('replaceEmojiShortcuts'),
        ].join('\n');
        const replace = new Function(source + '; return replaceEmojiShortcuts;')();
        for (const text of [
            'Agenda:Demo',
            'Agenda:demo',
            'price:$5',
            'issue:#12',
            'FOXDIE',
            '10:30',
            'mailto:me@a.com',
        ]) {
            assert.equal(replace(text), text);
        }
        assert.equal(replace(':D hello:) XD i<3u'), '😀 hello😃 😆 i❤️u');
    });
});
