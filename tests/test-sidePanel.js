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
    let floating;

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
        if (docked === name) docked = null;
        floating.delete(name);
        context.releaseSidePanel(name);
    }

    const PANELS = ['chat', 'caption', 'poll', 'breakout'];
    const isOpen = (name) => docked === name || floating.has(name);
    const openPanels = () => PANELS.filter(isOpen);

    // The real open functions, with the parts that only draw left out
    function useRealOpenFunctions() {
        const noop = () => {};
        Object.assign(context, {
            isCaptionBoxVisible: false,
            pinChatByDefault: true,
            hasOpenedChat: true,
            cancelChatSlideOut: noop,
            cancelCaptionSlideOut: noop,
            playSound: noop,
            chatCenter: () => floating.add('chat'),
            captionCenter: () => floating.add('caption'),
            syncParticipantsPanelVisibility: noop,
            syncChatToolbarButtons: noop,
            setTippy: noop,
            chatRoomBtn: {},
            bottomButtonsPlacement: 'top',
            captionBtn: { querySelector: () => ({}) },
            screenReaderAccessibility: { announceMessage: noop },
            canBePinned: () => true,
            chatPin: () => (floating.delete('chat'), open('chat')),
            captionPin: () => (floating.delete('caption'), open('caption')),
        });
        vm.runInContext(['showChatRoomDraggable', 'showCaptionDraggable'].map(extract).join('\n'), context);
    }

    function useSmallWindow() {
        context.canChatBePinned = () => false;
        context.canBePinned = () => false;
    }

    beforeEach(() => {
        docked = null;
        floating = new Set();
        context = vm.createContext({
            restored: [],
            sidePanelsBehind: [],
            isSwappingSidePanel: false,
            isMobileDevice: false,
            isDesktopDevice: true,
            showChatOnMessage: true,
            chatOnVideo: { isOn: () => false },
            isChatRoomVisible: false,
            isChatPinned: false,
            msgerInput: { value: '' },
            canChatBePinned: () => true,
            isSidePanelPinned: () => !!docked,
            sidePanels: Object.fromEntries(PANELS.map((name) => [name, panel(name)])),
            pinnablePanels: Object.fromEntries(PANELS.map((name) => [name, { isOpen: () => isOpen(name) }])),
        });
        vm.runInContext(
            [
                'takeSidePanel',
                'hideReplacedPanel',
                'isOnePanelAtATime',
                'getOtherOpenPanels',
                'isOtherPanelInTheWay',
                'closeOtherPanels',
                'queueSidePanel',
                'releaseSidePanel',
                'isChatKeptClosed',
                'openRoomPanel',
            ]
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

    it('chat and captions replace each other when clicked, and come back', () => {
        useRealOpenFunctions();
        context.showChatRoomDraggable();
        context.showCaptionDraggable();
        assert.deepEqual(openPanels(), ['caption']);
        assert.equal(docked, 'caption');
        close('caption');
        assert.equal(docked, 'chat');

        context.showCaptionDraggable();
        context.showChatRoomDraggable();
        assert.deepEqual(openPanels(), ['chat']);
        assert.equal(docked, 'chat');
        close('chat');
        assert.equal(docked, 'caption');
    });

    it('a new transcript does not take the place of the docked chat', () => {
        useRealOpenFunctions();
        context.showChatRoomDraggable();
        context.showCaptionDraggable({ isAutomatic: true });
        assert.equal(docked, 'chat');
        assert.deepEqual(openPanels(), ['chat', 'caption']);
    });

    it('on a small window the clicked panel closes the others, which do not come back', () => {
        useRealOpenFunctions();
        useSmallWindow();
        context.dockableRooms = { poll: { room: { style: {} } } };
        context.showChatRoomDraggable();
        context.showCaptionDraggable();
        assert.deepEqual(openPanels(), ['caption']);
        context.openRoomPanel('poll');
        floating.add('poll');
        assert.deepEqual(openPanels(), ['poll']);
        context.showChatRoomDraggable();
        assert.deepEqual(openPanels(), ['chat']);
        close('chat');
        assert.deepEqual(openPanels(), []);
    });

    it('on a small window what opens by itself does not cover the panel in use', () => {
        useSmallWindow();
        assert.equal(context.isOtherPanelInTheWay('caption'), false);
        floating.add('chat');
        assert.equal(context.isOtherPanelInTheWay('caption'), true);
        floating = new Set(['caption']);
        assert.equal(context.isChatKeptClosed(), true);
        context.dockableRooms = { poll: { room: { style: {} } } };
        context.openRoomPanel('poll', true);
        assert.deepEqual(openPanels(), ['caption']);
    });

    it('on a wide desktop a panel unpinned by the user stays open', () => {
        useRealOpenFunctions();
        floating.add('chat');
        context.showCaptionDraggable();
        assert.deepEqual(openPanels(), ['chat', 'caption']);
    });

    it('on a wide tablet the docked poll comes back after the floating chat', () => {
        useRealOpenFunctions();
        context.isDesktopDevice = false;
        open('poll');
        context.showChatRoomDraggable();
        assert.deepEqual(openPanels(), ['chat']);
        close('chat');
        assert.equal(docked, 'poll');
    });
});
