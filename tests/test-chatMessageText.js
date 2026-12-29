'use strict';

// npx mocha tests/test-chatMessageText.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');

const client = fs.readFileSync(path.join(__dirname, '../public/js/client.js'), 'utf8');

function extractFunction(name) {
    const start = client.search(new RegExp(`^(async )?function ${name}\\(`, 'm'));
    assert.notEqual(start, -1, `${name} not found`);
    return client.slice(start, client.indexOf('\n}\n', start) + 3);
}

const escapeTags = (text) => text.replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Like js-xss: a few tags stay without attributes, < and > are escaped everywhere else
const filterXSS = (html) =>
    html
        .split(/(<\/?(?:b|code|div|p|pre)\b[^<>]*>)/)
        .map((part, i) => (i % 2 ? part.replace(/\s[^>]*/, '') : escapeTags(part)))
        .join('');

// Like marked: & is always escaped in code, but entities are kept in text
const marked = {
    parse: (text) =>
        text
            .split(/`([^`]+)`/)
            .map((part, i) =>
                i % 2 ? `<code>${escapeTags(part.replace(/&/g, '&amp;'))}</code>` : part.replace(/>/g, '&gt;')
            )
            .join(''),
};

function setup({ markdown = false } = {}) {
    const { window } = new JSDOM('<div id="msg-0" data-msg-id="me_1" data-from-id="me"></div>');
    const sent = [];
    const context = vm.createContext({
        document: window.document,
        URL,
        filterXSS,
        marked,
        sent,
        console: { log() {} },
        Swal: { fire: async (options) => ({ isConfirmed: true, value: context.edit(options.inputValue) }) },
    });
    vm.runInContext(
        `let isChatMarkdownOn = ${markdown};
        let isChatPasteTxt = false;
        let isChatTranslating = false;
        const myPeerId = 'me', myPeerName = 'Me', myPeerAvatar = '', rightChatAvatar = '', swBg = '';
        const roomModeration = null, waitingMessages = null;
        const activeConversation = { type: 'public' };
        const msgerInput = { value: '' };
        const chatMessageRaw = new Map();
        const getId = (id) => document.getElementById(id);
        const hasOpenChatDataChannel = () => true;
        const isChatGPTConversationActive = () => false;
        const translateChatInput = async () => true;
        const createChatMessageId = () => 'me_1';
        const emitMsg = (from, avatar, to, msg) => sent.push(msg);
        const sendToDataChannel = ({ msg }) => sent.push(msg);
        const appendMessage = () => {};
        const applyChatMessageEdit = () => {};
        const cleanMessageInput = () => {};
        const getChatMessageEntry = () => null;
        ${[
            'sendChatMessage',
            'getChatModerationRule',
            'isOwnSharedChatMessage',
            'editMessage',
            'checkMsg',
            'renderMarkdown',
            'sanitizeHtml',
            'isHtml',
            'isValidHttpURL',
            'isImageURL',
            'getLink',
            'getPre',
            'getLineBreaks',
        ]
            .map(extractFunction)
            .join('\n')}
        this.send = (text) => ((msgerInput.value = text), sendChatMessage());`,
        context
    );

    // What the others see: they filter the message again before showing it
    const shown = () => {
        const el = window.document.createElement('div');
        el.innerHTML = filterXSS(sent.at(-1));
        return el;
    };
    return { context, shown };
}

describe('chat message text', () => {
    it('shows text as it was typed or pasted', async () => {
        for (const text of [
            'a < b and c > d',
            'const big = list.filter((x) => x.size > 10);\nif (a < b) {\n    run();\n}',
            'Anna wrote:\n> can you come at 5?\nYes, I can.',
            'Write &lt;br&gt;\nand not <br/>\nor <script>',
            'if a<b and c>d then stop',
            '<div class="box">hi</div>',
        ]) {
            const { context, shown } = setup();
            await context.send(text);
            assert.equal(shown().textContent, text);
        }
    });

    it('shows Markdown code and tags as they were typed', async () => {
        const { context, shown } = setup({ markdown: true });
        await context.send('`(x) => x < 3` and `&lt;br&gt;` return List<String>');
        assert.equal(shown().textContent, '(x) => x < 3 and &lt;br&gt; return List<String>');
        assert.equal(shown().querySelectorAll('code').length, 2);
    });

    it('edits the text as it was typed', async () => {
        const { context, shown } = setup();
        await context.send('a -> b');
        let box;
        context.edit = (value) => ((box = value), `${value}\nb -> c\nc -> d`);
        context.editMessage('msg-0');
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(box, 'a -> b');
        assert.equal(shown().textContent, 'a -> b\nb -> c\nc -> d');
    });
});
