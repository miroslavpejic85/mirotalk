'use strict';

// npx mocha tests/test-sidePanel.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const clientJs = fs.readFileSync(path.join(__dirname, '../public/js/client.js'), 'utf8');

function extract(name) {
    const start = clientJs.indexOf(`function ${name}(`);
    assert.ok(start > -1, `${name} must exist in client.js`);
    return clientJs.slice(start, clientJs.indexOf('\n}\n', start) + 2);
}

describe('side panel shared by chat, captions, polls and breakout rooms', () => {
    let context;
    let docked;

    // Each panel docks when shown and leaves the side panel when hidden, like in the room
    function panel(name) {
        return {
            isDocked: () => docked === name,
            getState: () => ({ from: name }),
            hide: () => close(name),
            show: (state) => {
                context.restored.push([name, state.from]);
                open(name);
            },
        };
    }

    function open(name) {
        context.takeSidePanel(name);
        docked = name;
    }

    function close(name) {
        docked = null;
        context.releaseSidePanel(name);
    }

    beforeEach(() => {
        docked = null;
        context = vm.createContext({
            restored: [],
            sidePanelsBehind: [],
            isSwappingSidePanel: false,
            isMobileDevice: false,
            showChatOnMessage: true,
            chatOnVideo: { isOn: () => false },
            isChatRoomVisible: false,
            msgerInput: { value: '' },
            canChatBePinned: () => true,
            isSidePanelPinned: () => !!docked,
            sidePanels: Object.fromEntries(['chat', 'caption', 'poll', 'breakout'].map((name) => [name, panel(name)])),
        });
        vm.runInContext(
            ['takeSidePanel', 'queueSidePanel', 'releaseSidePanel', 'isChatKeptClosed', 'openRoomPanel']
                .map(extract)
                .join('\n'),
            context
        );
    });

    it('brings back the replaced panels, last one first, with their state', () => {
        open('chat');
        open('poll');
        open('breakout');
        assert.equal(docked, 'breakout');
        close('breakout');
        assert.equal(docked, 'poll');
        close('poll');
        assert.equal(docked, 'chat');
        close('chat');
        assert.equal(docked, null);
        assert.deepEqual(context.restored, [
            ['poll', 'poll'],
            ['chat', 'chat'],
        ]);
    });

    it('does not bring back a panel that was opened again meanwhile', () => {
        open('chat');
        open('poll');
        open('chat');
        close('chat');
        assert.equal(docked, 'poll');
        close('poll');
        assert.equal(docked, null);
    });

    it('does not dock a panel back in a window that got too narrow', () => {
        open('chat');
        open('poll');
        context.canChatBePinned = () => false;
        close('poll');
        assert.equal(docked, null);
    });

    it('keeps the chat closed on a message while a poll is docked, then shows it', () => {
        assert.equal(context.isChatKeptClosed(), false, 'nothing docked: the message opens the chat');
        open('poll');
        assert.equal(context.isChatKeptClosed(), true);
        context.queueSidePanel('chat');
        close('poll');
        assert.equal(docked, 'chat');
    });

    it('a poll created by someone else does not close the chat on an unsent message', () => {
        const docks = [];
        context.dockRoom = (name) => docks.push(name);
        context.dockableRooms = { poll: { room: { style: {} } } };
        context.isChatPinned = true;
        context.msgerInput.value = 'Hello ev';
        context.openRoomPanel('poll', true);
        assert.deepEqual(docks, [], 'floats over the room');
        context.openRoomPanel('poll');
        assert.deepEqual(docks, ['poll'], 'the user asked for it: the draft is kept in the chat');
        context.msgerInput.value = '';
        context.openRoomPanel('poll', true);
        assert.deepEqual(docks, ['poll', 'poll']);
    });
});
