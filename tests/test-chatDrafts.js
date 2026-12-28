'use strict';

// npx mocha tests/test-chatDrafts.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const clientJs = fs.readFileSync(path.join(__dirname, '../public/js/client.js'), 'utf8');

function extract(name) {
    const start = clientJs.search(new RegExp(`(async )?function ${name}\\(`));
    assert.ok(start > -1, `${name} must exist in client.js`);
    return clientJs.slice(start, clientJs.indexOf('\n}\n', start) + 2);
}

describe('unsent chat messages', () => {
    let context;

    beforeEach(() => {
        const noop = () => {};
        context = vm.createContext({
            console: { warn: noop },
            Map,
            activeConversation: { type: 'public', peerName: '', peerId: '' },
            chatDrafts: new Map(),
            chatDraftKey: 'public',
            isChatPasteTxt: false,
            isChatOpenedByParticipantsBtn: false,
            isChatRoomVisible: false,
            isChatTranslating: false,
            chatTranslateLang: 'it',
            chatTranslationConfig: {},
            roomId: 'room',
            unreadMessages: { private: {} },
            chatOnVideo: { clear: noop },
            blurs: 0,
            msgerInput: { value: '', focus: noop, blur: () => context.blurs++ },
            msgerSendBtn: {},
            filterXSS: (text) => text,
            isValidHttpURL: () => false,
            getId: () => null,
            clearUnreadMessages: noop,
            updateConversationUi: noop,
            updateMsgerBackBtn: noop,
            filterMessagesByConversation: noop,
            checkLineBreaks: noop,
            refreshUnreadBadges: noop,
            toggleMsgerParticipantsEmptyNotice: noop,
            userLog: noop,
        });
        vm.runInContext(
            ['switchChatDraft', 'setActiveConversation', 'msgerRemovePeer', 'translateChatInput']
                .map(extract)
                .join('\n'),
            context
        );
    });

    it('keeps the text of each conversation in its own one', () => {
        const { msgerInput, setActiveConversation } = context;
        msgerInput.value = 'for everyone';
        setActiveConversation('private', 'Alice', 'a1');
        assert.equal(msgerInput.value, '');
        msgerInput.value = 'only for Alice';
        setActiveConversation('private', 'Bob', 'b1');
        assert.equal(msgerInput.value, '');
        setActiveConversation('public');
        assert.equal(msgerInput.value, 'for everyone');
        setActiveConversation('private', 'Alice', 'a1');
        assert.equal(msgerInput.value, 'only for Alice');
    });

    it('does not mix up a participant called like the public chat', () => {
        context.setActiveConversation('private', 'public', 'p1');
        context.msgerInput.value = 'private text';
        context.setActiveConversation('public');
        assert.equal(context.msgerInput.value, '');
    });

    it('does not leave a private text to everyone when the participant leaves, and gives it back on return', () => {
        context.setActiveConversation('private', 'Alice', 'a1');
        context.msgerInput.value = 'secret';
        context.msgerRemovePeer('a1');
        assert.equal(context.activeConversation.type, 'public');
        assert.equal(context.msgerInput.value, '');
        assert.equal(context.blurs, 1, 'the rest of the text being typed must not go to everyone');
        context.setActiveConversation('private', 'Alice', 'a2');
        assert.equal(context.msgerInput.value, 'secret');
    });

    it('does not send a translated message to the conversation opened meanwhile', async () => {
        context.setActiveConversation('private', 'Alice', 'a1');
        context.msgerInput.value = 'secret';
        context.signalingSocket = {
            request: async () => {
                context.setActiveConversation('public');
                return { text: 'segreto' };
            },
        };
        assert.equal(await context.translateChatInput(), false);
        assert.equal(context.msgerInput.value, '');
        context.setActiveConversation('private', 'Alice', 'a1');
        assert.equal(context.msgerInput.value, 'secret');
    });

    it('keeps fitting the input to the text typed after a paste', () => {
        const start = clientJs.indexOf('    msgerInput.oninput = function () {');
        const end = clientJs.indexOf('\n    };\n', clientJs.indexOf('    msgerInput.onpaste = ', start)) + 7;
        let fits = 0;
        context.checkLineBreaks = () => fits++;
        context.replaceEmojiShortcuts = (text) => text.replace(':)', '🙂');
        vm.runInContext(clientJs.slice(start, end), context);

        context.msgerInput.onpaste();
        fits = 0;
        context.msgerInput.value = 'pasted :)';
        context.msgerInput.oninput();
        assert.equal(fits, 1);
        assert.equal(context.msgerInput.value, 'pasted :)', 'pasted text is kept as it is');
    });
});
