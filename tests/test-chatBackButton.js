'use strict';

// npx mocha tests/test-chatBackButton.js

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

describe('chat back button', () => {
    let context;
    let sidebar;
    let pick;

    beforeEach(() => {
        const noop = () => {};
        sidebar = new Set(['msger-pinned-sidebar-open']);
        context = vm.createContext({
            roomModeration: null,
            window: { innerWidth: 1400 },
            activeConversation: { type: 'public', peerName: '', peerId: '' },
            isChatPinned: true,
            isMobileDevice: false,
            isChatRoomVisible: false,
            isParticipantsVisible: false,
            isConversationPickedFromList: false,
            isMsgerBackBtnToList: false,
            isOpeningParticipants: false,
            tooltip: 'Back to everyone',
            chatRoomBtn: null,
            participantsBtn: null,
            msgerBackBtn: {},
            msgerInput: { focus: noop },
            searchPeerBarName: { focus: noop },
            msgerCPBtn: { classList: { add: noop, remove: noop, contains: () => false } },
            msgerDraggable: {
                classList: {
                    add: (name) => sidebar.add(name),
                    remove: (name) => sidebar.delete(name),
                    contains: (name) => sidebar.has(name),
                },
            },
            setTippy: (element, content) => (context.tooltip = content),
            syncParticipantsPanelVisibility: (isVisible) => {
                context.isParticipantsVisible = isVisible;
                context.syncChatToolbarButtons();
            },
            filterXSS: (text) => text,
            switchChatDraft: noop,
            clearUnreadMessages: noop,
            updateConversationUi: noop,
            filterMessagesByConversation: noop,
        });
        vm.runInContext(
            [
                'setActiveConversation',
                'addMsgerPrivateBtn',
                'shouldDockParticipantsPanel',
                'syncChatToolbarButtons',
                'openPinnedParticipantsSidebar',
                'isParticipantsListShown',
                'isMsgerBackToList',
                'updateMsgerBackBtn',
                'msgerBack',
            ]
                .map(extract)
                .join('\n'),
            context
        );
        pick = (name) => {
            const button = {
                dataset: { value: name, peerId: name },
                addEventListener: (type, listener) => (button[type] = listener),
            };
            context.addMsgerPrivateBtn(button, ...Array(9).fill(null), name);
            button.click({ preventDefault: noop, target: { closest: () => null } });
        };
    });

    it('goes back to the pinned list the conversation was picked from', () => {
        pick('Alice');
        assert.equal(sidebar.has('msger-pinned-sidebar-open'), false);
        assert.equal(context.tooltip, 'Back to participants');
        context.msgerBack();
        assert.equal(sidebar.has('msger-pinned-sidebar-open'), true);
    });

    it('goes back to the full screen list on mobile', () => {
        Object.assign(context, { isChatPinned: false, isMobileDevice: true, isParticipantsVisible: true });
        context.window.innerWidth = 400;
        pick('Alice');
        assert.equal(context.isParticipantsVisible, false);
        assert.equal(context.tooltip, 'Back to participants');
        context.msgerBack();
        assert.equal(context.isParticipantsVisible, true);
        assert.equal(context.activeConversation.type, 'public'); // shown when the list is closed
    });

    it('goes back to everyone from a conversation not picked in the list', () => {
        pick('Alice');
        context.setActiveConversation('private', 'Bob', 'b1');
        assert.equal(context.tooltip, 'Back to everyone');
        context.msgerBack();
        assert.equal(context.activeConversation.type, 'public');
        assert.equal(sidebar.has('msger-pinned-sidebar-open'), false);
    });

    it('goes back to everyone while the list is beside the chat', () => {
        context.isChatPinned = false;
        pick('Alice');
        assert.equal(context.tooltip, 'Back to everyone');
        context.msgerBack();
        assert.equal(context.activeConversation.type, 'public');
    });
});
