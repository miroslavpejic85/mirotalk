'use strict';

// npx mocha tests/test-participantViewMobile.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const clientSource = fs.readFileSync(path.join(root, 'public/js/client.js'), 'utf8');
const gridSource = fs.readFileSync(path.join(root, 'public/js/videoGrid.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'public/views/client.html'), 'utf8');

function extractFunction(src, name) {
    const match = src.match(new RegExp(`function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}\\n`));
    assert.ok(match, `${name} not found`);
    return match[0];
}

function extractConst(src, name) {
    const match = src.match(new RegExp(`const ${name} = [^;]*;`));
    assert.ok(match, `${name} not found`);
    return match[0];
}

function setup(isMobile) {
    const select = html.match(
        /<div class="select-with-icon">\s*<i class="pv-icon select-value-icon"[^>]*><\/i>\s*<select id="participantViewMode"[\s\S]*?<\/select>\s*<\/div>/
    )[0];
    const menu = html.match(/<div\s+id="participantViewMenu"[\s\S]*?<\/button>\s*<\/div>/)[0];
    const dom = new JSDOM(
        `${select}${menu}<select id="pinVideoPositionSelect"><option value="speaker-left"></option>
        <option value="speaker-top"></option><option value="speaker-bottom"></option><option value="speaker-1:1"></option></select>
        <div id="videoMediaContainer"></div><div id="videoPinMediaContainer"></div>`,
        { runScripts: 'outside-only' }
    );
    const { window } = dom;
    window.eval(`
        var isMobileDevice = ${isMobile};
        var conferenceProfile = { lockView: false, defaultView: '' };
        var isChatPinned = false;
        var isCaptionPinned = false;
        var dockedRoom = null;
        var isSidePanelPinned = () => isChatPinned || isCaptionPinned;
        var isVideoPinned = false;
        var pinnedVideoPinButtonId = null;
        var isApplyingParticipantViewMode = false;
        var isPinSoundMuted = false;
        var sounds = [];
        var playSound = (name) => sounds.push(name);
        var lsSettings = {};
        var lS = { setSettings() {} };
        var pins = [];
        var isPresenter = false;
        var myVideoPinBtn = null;
        var allPeers = {};
        var participantViewMode = document.getElementById('participantViewMode');
        var pinVideoPositionSelect = document.getElementById('pinVideoPositionSelect');
        var videoMediaContainer = document.getElementById('videoMediaContainer');
        var videoPinMediaContainer = document.getElementById('videoPinMediaContainer');
        var getId = (id) => document.getElementById(id);
        var elemDisplay = (el, show, mode = 'flex') => { if (el) el.style.display = show ? mode : 'none'; };
        var resizeVideoMedia = () => {};
        var clearVideoFocusMode = () => {};
        var userLog = () => {};
        // Mimics the tile pin button click, which plays its own sound unless muted
        var autoPinVideoForLayout = () => {
            if (isVideoPinned) return true;
            if (!isPinSoundMuted) playSound('click');
            isVideoPinned = true;
            return true;
        };
        ${extractConst(clientSource, 'MOBILE_PARTICIPANT_VIEW_MODES')}
        ${extractFunction(clientSource, 'updateSelectValueIcon')}
        ${extractFunction(clientSource, 'removeUnsupportedMobileParticipantViews')}
        ${extractFunction(clientSource, 'appendPinButton')}
        ${extractFunction(clientSource, 'toggleVideoPin')}
        ${extractFunction(clientSource, 'setParticipantViewMode')}
        ${extractFunction(clientSource, 'applyParticipantViewMode')}
        window.api = {
            setParticipantViewMode,
            sounds: () => sounds,
            getPinSoundMuted: () => isPinSoundMuted,
            removeUnsupportedMobileParticipantViews,
            appendPinButton,
            toggleVideoPin,
            setPinned: (v) => (isVideoPinned = v),
            getPinned: () => isVideoPinned,
        };
    `);
    return {
        window,
        api: window.api,
        select: window.document.getElementById('participantViewMode'),
        pin: window.document.getElementById('videoPinMediaContainer'),
        grid: window.document.getElementById('videoMediaContainer'),
    };
}

describe('Participant view on mobile (P2P)', () => {
    it('offers only grid, speaker top/bottom and 1:1 on mobile, in settings and in the toolbar menu', () => {
        const { api, select, window } = setup(true);
        api.removeUnsupportedMobileParticipantViews();
        assert.deepEqual(
            [...select.options].map((o) => o.value),
            ['grid', 'speaker-top', 'speaker-bottom', 'speaker-1:1']
        );
        assert.deepEqual(
            [...window.document.querySelectorAll('#participantViewMenu [data-participant-view]')].map(
                (b) => b.dataset.participantView
            ),
            ['grid', 'speaker-top', 'speaker-bottom', 'speaker-1:1']
        );
    });

    it('pins the speaker for supported modes and falls back to grid for side views', () => {
        const { api, select } = setup(true);
        api.removeUnsupportedMobileParticipantViews();

        api.setParticipantViewMode('speaker-top', false, false);
        assert.equal(select.value, 'speaker-top');
        assert.equal(api.getPinned(), true);

        api.setPinned(false);
        api.setParticipantViewMode('speaker-left', false, false);
        assert.equal(select.value, 'grid');
        assert.equal(api.getPinned(), false);
    });

    it('keeps every view available on desktop', () => {
        const { api, select } = setup(false);
        api.setParticipantViewMode('speaker-left', false, false);
        assert.equal(select.value, 'speaker-left');
        assert.equal(select.options.length, 6);
    });

    it('keeps every participant on the server locked view', () => {
        const { api, select, window } = setup(false);
        window.eval(`conferenceProfile = { lockView: true, defaultView: 'speaker-top' };`);
        api.setParticipantViewMode('grid', false, false);
        assert.equal(select.value, 'speaker-top');
        api.setParticipantViewMode('speaker-left', false);
        assert.equal(select.value, 'speaker-top');
    });

    it('plays one click sound for every user-selected view, including speaker-to-speaker switches', () => {
        const { api } = setup(false);

        api.setParticipantViewMode('speaker-left', false);
        assert.equal(api.sounds().length, 1, 'the auto-pin click is silenced, not doubled');
        api.setParticipantViewMode('speaker-right', false);
        api.setParticipantViewMode('speaker-bottom', false);
        assert.equal(api.sounds().length, 3);
        assert.equal(api.getPinSoundMuted(), false);

        api.setParticipantViewMode('speaker-top', false, false);
        assert.equal(api.sounds().length, 3, 'programmatic changes stay silent');
    });

    it('shows the layout icon of the selected participant view in the settings select', () => {
        const { api, select } = setup(false);
        const icon = select.parentElement.querySelector('.select-value-icon');

        api.setParticipantViewMode('speaker-1:1', false, false);
        assert.equal(icon.className, 'pv-icon select-value-icon pv-icon-speaker-1-1');

        api.setParticipantViewMode('unknown', false, false);
        assert.equal(icon.className, 'pv-icon select-value-icon pv-icon-grid', 'falls back with the grid icon');
    });

    it('keeps a hidden pin button in the nav bar on mobile so layouts can pin tiles', () => {
        const { window, api } = setup(true);
        const navBar = window.document.createElement('div');
        const pinBtn = window.document.createElement('button');
        api.appendPinButton(navBar, pinBtn);
        assert.equal(pinBtn.parentElement, navBar);
        assert.equal(pinBtn.style.display, 'none');

        const desktop = setup(false);
        const dNav = desktop.window.document.createElement('div');
        const dPin = desktop.window.document.createElement('button');
        desktop.api.appendPinButton(dNav, dPin);
        assert.notEqual(dPin.style.display, 'none');
    });

    it('uses a fixed-size thumbnail strip on every device and maps side positions to speaker top on mobile', () => {
        const stripSize = 'var(--pinned-strip-size, 20vh)';
        const stripWithBar = `calc(${stripSize} + var(--buttons-bar-reserve, 0px))`;

        const { api, pin, grid } = setup(true);
        api.setPinned(true);
        api.toggleVideoPin('speaker-top');
        assert.equal(pin.style.height, `calc(100% - ${stripWithBar})`);
        assert.equal(grid.style.top, `calc(100% - ${stripWithBar})`);
        assert.equal(grid.style.height, stripWithBar);

        api.toggleVideoPin('speaker-left');
        assert.equal(pin.style.width, '100%');
        assert.equal(grid.style.top, `calc(100% - ${stripWithBar})`, 'side maps to speaker-top');

        const desktop = setup(false);
        desktop.api.setPinned(true);
        desktop.api.toggleVideoPin('speaker-top');
        assert.equal(desktop.grid.style.height, stripWithBar, 'desktop strip has the same fixed size');

        // Strip on top: the buttons bar reserve belongs to the speaker below it
        desktop.api.toggleVideoPin('speaker-bottom');
        assert.equal(desktop.grid.style.height, stripSize);
        assert.equal(desktop.pin.style.top, stripSize);
        assert.equal(desktop.pin.style.height, `calc(100% - ${stripSize})`);

        // Desktop side views use a bounded column, the pinned speaker takes the rest
        const column = 'clamp(var(--pinned-column-min, 200px), 20%, var(--pinned-column-max, 320px))';
        desktop.api.toggleVideoPin('speaker-left');
        assert.equal(desktop.pin.style.width, `calc(100% - ${column})`);
        assert.equal(desktop.grid.style.width, column);
        assert.equal(desktop.grid.style.left, `calc(100% - ${column})`);
        desktop.api.toggleVideoPin('speaker-right');
        assert.equal(desktop.pin.style.left, column);
    });

    it('lays out the tiles next to the pinned speaker as one scrollable row', () => {
        const dom = new JSDOM(
            `<div id="grid" class="screen-stage">${[0, 1, 2, 3, 4]
                .map((i) => `<div class="Camera" data-screen-stage="${i ? '' : 'main'}"></div>`)
                .join('')}</div>`,
            { runScripts: 'outside-only' }
        );
        const { window } = dom;
        window.eval(`
            var isMobileDevice = true;
            var isVideoPinned = true;
            var customRatio = false;
            var ratio = 1;
            var setSP = () => {};
            var grid = document.getElementById('grid');
            Object.defineProperty(grid, 'offsetWidth', { value: 410, configurable: true });
            Object.defineProperty(grid, 'offsetHeight', { value: 210, configurable: true });
            ${extractFunction(gridSource, 'layoutPinnedStrip')}
            window.layoutPinnedStrip = layoutPinnedStrip;
        `);
        const grid = window.document.getElementById('grid');
        const cameras = [...grid.children];

        assert.equal(window.layoutPinnedStrip(grid, 5), true);
        assert.ok(grid.classList.contains('pinned-strip'));
        assert.ok(grid.classList.contains('pinned-strip-overflow'), '5 tiles do not fit, so the row scrolls');
        assert.ok(!grid.classList.contains('screen-stage'));
        assert.ok(
            cameras.every((c) => c.style.width === '156px' && c.style.height === '117px'),
            'fixed 4:3 tiles'
        );
        assert.ok(cameras.every((c) => !c.hasAttribute('data-screen-stage')));

        window.eval('isMobileDevice = false;');
        assert.equal(window.layoutPinnedStrip(grid, 5), true, 'desktop strips are supported too');
        assert.ok(!grid.classList.contains('pinned-strip-vertical'));

        window.eval(`
            Object.defineProperty(grid, 'offsetWidth', { value: 300, configurable: true });
            Object.defineProperty(grid, 'offsetHeight', { value: 800, configurable: true });
        `);
        assert.equal(window.layoutPinnedStrip(grid, 5), true, 'speaker left/right column');
        assert.ok(grid.classList.contains('pinned-strip-vertical'));
        assert.ok(grid.classList.contains('pinned-strip-overflow'), '5 column tiles do not fit, so it scrolls');
        assert.ok(
            cameras.every((c) => c.style.width === '280px' && c.style.height === '210px'),
            'full column width'
        );

        window.eval(`
            Object.defineProperty(grid, 'offsetWidth', { value: 410, configurable: true });
            Object.defineProperty(grid, 'offsetHeight', { value: 210, configurable: true });
            isVideoPinned = false;
        `);
        assert.equal(window.layoutPinnedStrip(grid, 5), false);
        assert.ok(!grid.classList.contains('pinned-strip'));
    });

    describe('focus mode in speaker views', () => {
        function setupFocus() {
            const tile = (id) =>
                `<div class="Camera" id="${id}_videoWrap"><video id="${id}___video"></video>` +
                `<button id="${id}_pinUnpin"></button><button id="${id}_focusMode"></button></div>`;
            const dom = new JSDOM(
                `<div id="videoPinMediaContainer"></div><div id="videoMediaContainer">${tile('a')}${tile('b')}</div>`,
                { runScripts: 'outside-only' }
            );
            const { window } = dom;
            window.eval(`
                var isMobileDevice = false;
                var isHideMeActive = false;
                var roomFollowMe = null;
                var isHideALLVideosActive = false;
                var isScreenStreaming = false;
                var isChatPinned = false;
                var isCaptionPinned = false;
                var dockedRoom = null;
                var isSidePanelPinned = () => isChatPinned || isCaptionPinned;
                var isVideoPinned = false;
                var isApplyingParticipantViewMode = false;
                var isPinSoundMuted = false;
                var isApplyingFocusMode = false;
                var pinnedVideoPlayerId = null;
                var pinnedVideoPinButtonId = null;
                var restorePinnedVideoToGrid = null;
                var participantViewRestoreTimer = null;
                var focusedVideo = null;
                var focusRestoreView = null;
                var participantViewMode = { value: 'speaker-top' };
                var views = [];
                var layouts = [];
                var videoMediaContainer = document.getElementById('videoMediaContainer');
                var videoPinMediaContainer = document.getElementById('videoPinMediaContainer');
                var getId = (id) => document.getElementById(id);
                var elemDisplay = (el, show, mode = 'flex') => { if (el) el.style.display = show ? mode : 'none'; };
                var setColor = (el, color) => (el.style.color = color);
                var playSound = () => {};
                var userLog = () => {};
                var adaptAspectRatio = () => {};
                var resizeVideoMedia = () => {};
                var scheduleParticipantViewRestore = () => {};
                var setParticipantViewMode = (mode) => views.push(mode);
                var toggleVideoPin = (position) => layouts.push(position);
                ${extractFunction(clientSource, 'handleVideoPinUnpin')}
                ${extractFunction(clientSource, 'removeVideoPinMediaContainer')}
                ${extractFunction(clientSource, 'videoMediaContainerUnpin')}
                ${extractFunction(clientSource, 'handleVideoFocusMode')}
                ${extractFunction(clientSource, 'toggleVideoFocusMode')}
                ${extractFunction(clientSource, 'clearVideoFocusMode')}
                ${extractFunction(clientSource, 'runFocusPinChange')}
                ${extractFunction(clientSource, 'leavePinnedViewForFocus')}
                ${extractFunction(clientSource, 'restorePinnedViewAfterFocus')}
                for (const id of ['a', 'b']) {
                    handleVideoPinUnpin(id + '___video', id + '_pinUnpin', id + '_videoWrap', id);
                    handleVideoFocusMode(getId(id + '_focusMode'), getId(id + '_videoWrap'), getId(id + '___video'));
                }
                window.api = {
                    views,
                    layouts,
                    clearVideoFocusMode,
                    state: () => ({ isHideALLVideosActive, isVideoPinned, pinnedVideoPlayerId }),
                };
            `);
            const $ = (id) => window.document.getElementById(id);
            $('a_pinUnpin').click();
            assert.equal($('a_videoWrap').parentElement.id, 'videoPinMediaContainer');
            return { api: window.api, $ };
        }

        it('shows only the focused thumbnail, full size, and brings the same speaker view back', () => {
            const { api, $ } = setupFocus();

            $('b_focusMode').click();
            assert.equal(api.state().isHideALLVideosActive, true);
            assert.equal(api.state().isVideoPinned, false, 'the speaker layout is left while focused');
            assert.equal($('a_videoWrap').parentElement.id, 'videoMediaContainer');
            assert.equal($('a_videoWrap').style.display, 'none');
            assert.equal($('b_videoWrap').style.width, '100%');
            assert.equal($('b_videoWrap').style.height, '100%');
            assert.ok($('b___video').hasAttribute('focus-mode'));
            assert.equal($('b_focusMode').style.color, 'var(--state-on)');
            assert.deepEqual([...api.views], [], 'the grid view is not saved');

            $('b_focusMode').click();
            assert.equal(api.state().isHideALLVideosActive, false);
            assert.equal(api.state().pinnedVideoPlayerId, 'a___video', 'the same speaker is pinned again');
            assert.equal($('a_videoWrap').parentElement.id, 'videoPinMediaContainer');
            assert.equal(api.layouts.at(-1), 'speaker-top');
            assert.equal($('b_videoWrap').style.display, 'block');
            assert.ok(!$('b___video').hasAttribute('focus-mode'));
            assert.equal($('b_focusMode').style.color, 'var(--ink)');
        });

        it('focuses the pinned speaker too, without leaving an empty strip or a stuck focus', () => {
            const { api, $ } = setupFocus();

            $('a_focusMode').click();
            assert.equal($('a_videoWrap').parentElement.id, 'videoMediaContainer');
            assert.ok($('a___video').hasAttribute('focus-mode'));
            assert.equal($('b_videoWrap').style.display, 'none');

            api.clearVideoFocusMode();
            assert.equal(api.state().isHideALLVideosActive, false);
            assert.equal(api.state().pinnedVideoPlayerId, 'a___video');
        });

        it('ends focus mode without restoring the old speaker when a new layout or pin is chosen', () => {
            const { api, $ } = setupFocus();

            $('b_focusMode').click();
            $('b_pinUnpin').click();
            assert.equal(api.state().isHideALLVideosActive, false);
            assert.equal(api.state().pinnedVideoPlayerId, 'b___video');
            assert.equal($('a_videoWrap').parentElement.id, 'videoMediaContainer');
            assert.equal($('a_videoWrap').style.display, 'block');

            $('a_focusMode').click();
            api.clearVideoFocusMode(false);
            assert.equal(api.state().isHideALLVideosActive, false);
            assert.equal(api.state().isVideoPinned, false, 'the caller applies its own view');
        });

        it('resets a focus whose tile is gone instead of keeping every tile hidden', () => {
            const { api, $ } = setupFocus();

            $('b_focusMode').click();
            $('b_videoWrap').remove();
            api.clearVideoFocusMode();
            assert.equal(api.state().isHideALLVideosActive, false);
            assert.equal($('a_videoWrap').style.display, 'block');
            assert.equal(api.state().pinnedVideoPlayerId, 'a___video');
        });
    });
});

describe('P2P my own tile on the main stage', () => {
    function setupStage({ leading = false } = {}) {
        const dom = new JSDOM('<div id="videoPinMediaContainer"></div><div id="videoMediaContainer"></div>', {
            runScripts: 'outside-only',
        });
        const { window } = dom;
        const timers = [];
        window.setTimeout = (callback) => timers.push(callback);
        window.clearTimeout = (id) => delete timers[id - 1];
        window.eval(`
            var isPresenter = true;
            var isHideALLVideosActive = false, isApplyingFocusMode = false, isScreenStreaming = false;
            var isVideoPinned = false, isApplyingParticipantViewMode = false, isPinSoundMuted = false;
            var isMyVideoAutoPinned = false, participantViewRestoreTimer = null;
            var pinnedVideoPlayerId = null, pinnedVideoPinButtonId = null, restorePinnedVideoToGrid = null;
            var allPeers = {}, myVideoPinBtn = null, myVideoWrap = null;
            var roomFollowMe = { leading: ${leading}, layoutChanged() {}, tileAdded() {} };
            var lsSettings = { participant_view: 'speaker-top' };
            var hideMeBtn = document.createElement('button');
            hideMeBtn.innerHTML = '<i></i>';
            var className = {};
            var screenReaderAccessibility = { announceMessage() {} };
            var videoMediaContainer = document.getElementById('videoMediaContainer');
            var videoPinMediaContainer = document.getElementById('videoPinMediaContainer');
            var getId = (id) => document.getElementById(id);
            var elemDisplay = (el, show, mode = 'flex') => (el.style.display = show ? mode : 'none');
            var setColor = () => {}, adaptAspectRatio = () => {}, resizeVideoMedia = () => {};
            var toggleVideoPin = () => {}, syncScreenCameraLayout = () => {}, clearVideoFocusMode = () => {};
            var sounds = [], views = [];
            var playSound = (name) => sounds.push(name);
            var removeVideoPinMediaContainer = () => {
                isVideoPinned = false;
                pinnedVideoPlayerId = pinnedVideoPinButtonId = null;
            };
            var setParticipantViewMode = (view) => {
                views.push(view);
                if (view !== 'grid') autoPinVideoForLayout();
            };
            ${[
                'handleVideoPinUnpin',
                'scheduleParticipantViewRestore',
                'isStageAvailable',
                'autoPinVideoForLayout',
                'handleHideMe',
            ]
                .map((name) => extractFunction(clientSource, name))
                .join('\n')}
        `);
        const flush = () => timers.splice(0).forEach((callback) => callback?.());
        const join = (peerId, { peer_presenter = false } = {}) => {
            const isMe = peerId === 'me';
            const [video, pin, wrap] = isMe
                ? ['myVideo', 'myVideoPinBtn', 'myVideoWrap']
                : [`${peerId}___video`, `${peerId}_pinUnpin`, `${peerId}_videoWrap`];
            window.document
                .getElementById('videoMediaContainer')
                .insertAdjacentHTML(
                    'beforeend',
                    `<div class="Camera" id="${wrap}"><video id="${video}"></video><button id="${pin}"></button></div>`
                );
            if (isMe) window.eval("myVideoPinBtn = getId('myVideoPinBtn'); myVideoWrap = getId('myVideoWrap')");
            else window.eval('allPeers')[peerId] = { peer_presenter };
            window.eval('handleVideoPinUnpin')(video, pin, wrap, peerId);
        };
        return { window, join, flush, pinned: () => window.eval('pinnedVideoPlayerId') };
    }

    it('shows a remote presenter first, then anyone else', () => {
        const { window, join, flush, pinned } = setupStage();
        join('me');
        join('bob');
        flush();
        assert.equal(pinned(), 'bob___video');

        const other = setupStage();
        other.join('me');
        other.join('bob');
        other.join('eve', { peer_presenter: true });
        other.flush();
        assert.equal(other.pinned(), 'eve___video');

        window.eval('handleHideMe(true)');
        assert.equal(pinned(), 'bob___video', 'hiding myself does not put me on the stage');
    });

    it('gives my place to the first one who joins, silently, unless I pinned myself', () => {
        const { window, join, flush, pinned } = setupStage();
        join('me');
        flush();
        assert.equal(pinned(), 'myVideo', 'alone I am on the stage');
        window.eval('sounds.length = 0; views.length = 0');
        join('bob');
        flush();
        assert.equal(pinned(), 'bob___video');
        assert.equal(window.eval('myVideoWrap.parentElement.id'), 'videoMediaContainer');
        assert.equal(window.eval('sounds.length'), 0);
        assert.equal(window.eval('views.includes("grid")'), false);

        window.eval('myVideoPinBtn.click()');
        join('eve');
        flush();
        assert.equal(pinned(), 'myVideo', 'my own choice stays');
    });

    it('keeps a Follow me leader on the stage everyone watches', () => {
        const { join, flush, pinned } = setupStage({ leading: true });
        join('me');
        flush();
        join('bob');
        flush();
        assert.equal(pinned(), 'myVideo');
    });
});
