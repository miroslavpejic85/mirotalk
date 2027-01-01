'use strict';

// npx mocha tests/test-videoVisibility.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');
const { resolveConferenceProfile } = require('../public/js/conferenceProfile');

const client = fs.readFileSync(path.join(__dirname, '../public/js/client.js'), 'utf8');

function extractFunction(name) {
    const start = client.search(new RegExp(`^(async )?function ${name}\\(`, 'm'));
    assert.notEqual(start, -1, `${name} not found`);
    const end = client.indexOf('\n}\n', start);
    return client.slice(start, end + 3);
}

function extractConst(name) {
    const match = client.match(new RegExp(`^const ${name} = [^;]*;`, 'm'));
    assert.ok(match, `${name} not found`);
    return match[0];
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('P2P viewer-driven video (sender side)', () => {
    function makeSender(track, encodings = [{ active: true }]) {
        return {
            track,
            params: { encodings },
            applied: [],
            getParameters() {
                return JSON.parse(JSON.stringify(this.params));
            },
            async setParameters(params) {
                this.params = params;
                this.applied.push(params.encodings[0]);
            },
        };
    }

    function setup() {
        const camera = { kind: 'video', getSettings: () => ({ height: 720 }) };
        const screen = { kind: 'video', getSettings: () => ({ height: 1080 }) };
        const mic = { kind: 'audio' };
        const toViewer = [makeSender(camera), makeSender(screen), makeSender(mic)];
        const toOther = [makeSender(camera)];
        const context = vm.createContext({
            console: { warn() {} },
            peerConnections: { viewer: { getSenders: () => toViewer }, other: { getSenders: () => toOther } },
            localVideoMediaStream: 'cam',
            localScreenMediaStream: 'screen',
            getVideoTrack: (stream) => (stream === 'cam' ? camera : stream === 'screen' ? screen : null),
        });
        vm.runInContext(
            `const peerVideoViews = {};
            ${extractConst('VIDEO_VIEW_HEIGHTS')}
            ${['handleVideoView', 'applyPeerVideoView', 'getVideoViewScale'].map(extractFunction).join('\n')}
            globalThis.api = { handleVideoView, peerVideoViews };`,
            context
        );
        return { api: context.api, toViewer, toOther };
    }

    it('stops or scales a video only on the connection of the viewer who asked', async () => {
        const { api, toViewer, toOther } = setup();

        api.handleVideoView('viewer', { media: 'video', visible: false, quality: 'low' });
        await tick();
        assert.equal(toViewer[0].params.encodings[0].active, false, 'hidden camera tile: camera not sent');
        assert.equal(toOther[0].applied.length, 0, 'other viewers keep receiving it');

        api.handleVideoView('viewer', { media: 'video', visible: true, quality: 'low' });
        api.handleVideoView('viewer', { media: 'screen', visible: true, quality: 'medium' });
        await tick();
        assert.deepEqual(toViewer[0].params.encodings[0], { active: true, scaleResolutionDownBy: 4 }, '720p -> 180p');
        assert.deepEqual(
            toViewer[1].params.encodings[0],
            { active: true, scaleResolutionDownBy: 1.5 },
            '1080p -> 720p'
        );

        api.handleVideoView('viewer', { media: 'video', visible: true, quality: 'high' });
        await tick();
        assert.equal(toViewer[0].params.encodings[0].scaleResolutionDownBy, 1, 'big tile: full resolution');
        assert.equal(toViewer[2].applied.length, 0, 'audio is never touched');
    });

    it('ignores invalid views and senders that are not negotiated yet', async () => {
        const { api, toViewer } = setup();
        api.handleVideoView('viewer', { media: 'audio', visible: false, quality: 'low' });
        api.handleVideoView('viewer', { media: 'video', visible: 'no', quality: 'low' });
        await tick();
        assert.equal(toViewer[0].applied.length, 0);

        toViewer[0].params = { encodings: [] };
        api.handleVideoView('viewer', { media: 'video', visible: false, quality: 'low' });
        await tick();
        assert.equal(toViewer[0].applied.length, 0, 'applied again on signaling stable');
        assert.deepEqual(JSON.parse(JSON.stringify(api.peerVideoViews.viewer.video)), {
            visible: false,
            quality: 'low',
        });
    });
});

describe('P2P Opus DTX', () => {
    const context = vm.createContext({});
    vm.runInContext(`${extractFunction('setOpusDtx')} globalThis.setOpusDtx = setOpusDtx;`, context);
    const sdp = 'a=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;useinbandfec=1\r\na=rtpmap:63 red/48000/2\r\n';

    it('sets usedtx on the Opus fmtp of the remote description, or removes it', () => {
        const on = context.setOpusDtx(sdp, true);
        assert.match(on, /a=fmtp:111 minptime=10;useinbandfec=1;usedtx=1\r\n/);
        assert.equal(context.setOpusDtx(on, false), sdp);
        assert.equal(context.setOpusDtx('v=0\r\n', true), 'v=0\r\n', 'no Opus, nothing to change');
    });
});

describe('P2P max visible tiles', () => {
    function setup(max, tiles, pinned = '') {
        const dom = new JSDOM(
            `<div id="videoPinMediaContainer">${pinned}</div><div id="videoMediaContainer">${tiles}</div>`,
            { runScripts: 'outside-only' }
        );
        const { window } = dom;
        window.eval(`
            var conferenceProfile = { maxVisibleTiles: ${max} };
            var isHideALLVideosActive = false;
            var videoMediaContainer = document.getElementById('videoMediaContainer');
            var videoPinMediaContainer = document.getElementById('videoPinMediaContainer');
            var getId = (id) => document.getElementById(id);
            var allPeers = {};
            var participantsBtn = null;
            var peerLastSpokeAt = new Map([['c', 5]]);
            ${extractFunction('applyMaxVisibleTiles')}
            ${extractFunction('updateHiddenTilesBadge')}
            window.applyMaxVisibleTiles = applyMaxVisibleTiles;
        `);
        const shown = () =>
            [...window.document.querySelectorAll('[id$="_videoWrap"]')]
                .filter((el) => el.style.display !== 'none')
                .map((el) => el.id.replace('_videoWrap', ''));
        return { window, shown, badge: () => window.document.getElementById('hiddenTilesBadge')?.textContent };
    }
    const wrap = (id, cameraOff) => `<div id="${id}_videoWrap" class="Camera" data-camera-off="${cameraOff}"></div>`;

    it('shows cameras that are on first, then recent speakers, never collapsing my own tile', () => {
        const tiles = ['my', 'a', 'b', 'c', 'd'].map((id) => wrap(id, 'true')).join('') + wrap('e', 'false');
        const { window, shown, badge } = setup(3, tiles.replace('my_videoWrap', 'myVideoWrap'));
        assert.equal(window.applyMaxVisibleTiles(), true);
        assert.deepEqual(shown(), ['a', 'c', 'e']);
        assert.match(badge(), /\+2/);
    });

    it('counts a pinned remote speaker as one of the visible participants and restores tiles when it is raised', () => {
        const tiles = ['a', 'b', 'c'].map((id) => wrap(id, 'false')).join('');
        const { window, shown, badge } = setup(2, tiles, wrap('host', 'false'));
        window.applyMaxVisibleTiles();
        assert.deepEqual(shown(), ['host', 'c'], 'pinned host + 1 thumbnail');
        assert.match(badge(), /\+2/);

        window.eval('conferenceProfile.maxVisibleTiles = 10;');
        assert.equal(window.applyMaxVisibleTiles(), true);
        assert.deepEqual(shown(), ['host', 'a', 'b', 'c']);
        assert.equal(badge(), undefined);
        assert.equal(window.applyMaxVisibleTiles(), false, 'nothing left to change');
    });

    it('shows a collapsed tile again once it is pinned as the speaker', () => {
        const tiles = ['a', 'b'].map((id) => wrap(id, 'false')).join('');
        const { window, shown } = setup(1, tiles);
        window.applyMaxVisibleTiles();
        assert.deepEqual(shown(), ['a']);
        // Speaker focus pins b while collapsed
        window.document
            .getElementById('videoPinMediaContainer')
            .appendChild(window.document.getElementById('b_videoWrap'));
        window.applyMaxVisibleTiles();
        assert.deepEqual(shown(), ['b'], 'pinned b is visible, a is collapsed: still 1 other on screen');
    });
});

describe('P2P dominant speaker focus', () => {
    it('pins whoever keeps talking in the speaker views, silently and without falling back to grid', () => {
        const dom = new JSDOM('<button id="bob_pinUnpin"></button>', { runScripts: 'outside-only' });
        const { window } = dom;
        window.eval(`
            var conferenceProfile = { dominantSpeakerFocus: true };
            var participantViewMode = { value: 'speaker-top' };
            var pinnedVideoPlayerId = 'alice___video';
            var followMeView = null;
            var isPinSoundMuted = false;
            var isApplyingParticipantViewMode = false;
            var clicks = [];
            var getId = (id) => document.getElementById(id);
            var toggleVideoPin = () => {};
            document.getElementById('bob_pinUnpin').onclick = () =>
                clicks.push({ sound: !isPinSoundMuted, programmatic: isApplyingParticipantViewMode });
            ${extractConst('speakerFocus')}
            ${extractFunction('handleSpeakerFocus')}
            window.handleSpeakerFocus = handleSpeakerFocus;
        `);
        const clock = { now: 10000 };
        window.Date.now = () => clock.now;

        window.handleSpeakerFocus('bob');
        clock.now += 500;
        window.handleSpeakerFocus('bob');
        assert.equal(window.eval('clicks.length'), 0, 'a short sound does not switch');

        clock.now += 600;
        window.handleSpeakerFocus('bob');
        assert.equal(window.eval('JSON.stringify(clicks)'), JSON.stringify([{ sound: false, programmatic: true }]));
        assert.equal(window.eval('isPinSoundMuted'), false, 'the user setting is restored');

        window.eval("pinnedVideoPlayerId = 'carl___screen'; clicks = [];");
        clock.now += 5000;
        window.handleSpeakerFocus('bob');
        clock.now += 1200;
        window.handleSpeakerFocus('bob');
        assert.equal(window.eval('clicks.length'), 0, 'a pinned screen share stays the focus');

        window.eval("pinnedVideoPlayerId = 'alice___video'; followMeView = { type: 'pin', mediaId: 'alice___video' };");
        clock.now += 5000;
        window.handleSpeakerFocus('bob');
        clock.now += 1200;
        window.handleSpeakerFocus('bob');
        assert.equal(window.eval('clicks.length'), 0, 'what the presenter shows with follow me stays too');
    });
});

describe('P2P conference profile and room switching', () => {
    it('resolves the device profile from the server config', () => {
        const mobile = resolveConferenceProfile({ mobile: { maxVisibleTiles: 3, videoResolution: '360p' } }, true);
        assert.equal(mobile.maxVisibleTiles, 3);
        assert.equal(mobile.videoResolution, '360p');
        assert.equal(mobile.opusDtx, false);
        assert.equal(resolveConferenceProfile(null, false).opusDtx, true);
        assert.equal(resolveConferenceProfile({ desktop: { videoResolution: 'VGA' } }, false).videoResolution, 'vga');
        assert.equal(resolveConferenceProfile({ desktop: { videoResolution: 'bogus' } }, false).videoResolution, 'hd');
    });

    it('switches to another active room in the same tab through exitRoom', async () => {
        const exits = [];
        const item = {};
        let confirmed = false;
        const context = vm.createContext({
            roomId: 'current',
            isLeavingRoom: false,
            confirmInline: async (anchor) => anchor === item && confirmed,
            getBreakoutRoomURL: (room) => `/join/${room}?name=Bob&notify=0`,
            exitRoom: (url) => exits.push(url),
        });
        vm.runInContext(`${extractFunction('switchToRoom')} globalThis.switchToRoom = switchToRoom;`, context);
        await context.switchToRoom('party-2', item);
        assert.deepEqual(exits, []);
        confirmed = true;
        await context.switchToRoom('current', item);
        await context.switchToRoom('party-2', item);
        assert.deepEqual(exits, ['/join/party-2?name=Bob&notify=0']);
    });
});
