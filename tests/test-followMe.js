'use strict';

// npx mocha tests/test-followMe.js

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawn } = require('child_process');
const sinon = require('sinon');
const { JSDOM } = require('jsdom');
const { io } = require('socket.io-client');

const PORT = 3086;
const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('follow me', () => {
    describe('client state', () => {
        let clock;
        let input;
        let me;
        let sent;
        let notices;
        let applied;
        let layout;
        let tileReady;
        let followMe;

        beforeEach(() => {
            clock = sinon.useFakeTimers();
            const dom = new JSDOM('<input type="checkbox" />');
            input = dom.window.document.querySelector('input');
            const context = vm.createContext({ window: {}, setTimeout, clearTimeout });
            vm.runInContext(`${read('public/js/followMe.js')}\nglobalThis.RoomFollowMe = RoomFollowMe;`, context);
            me = { id: 'me', presenter: false };
            sent = [];
            notices = [];
            applied = [];
            layout = null;
            tileReady = true;
            followMe = new context.RoomFollowMe({
                input,
                send: (...args) => sent.push(args),
                getMyPeerId: () => me.id,
                isPresenter: () => me.presenter,
                getTarget: () => layout,
                applyTarget: (target) => {
                    applied.push(target);
                    return !target || tileReady;
                },
                notify: (text) => notices.push(text),
            });
        });

        afterEach(() => clock.restore());

        const pin = (peer_id) => ({ type: 'pin', kind: 'video', peer_id });

        it('sends only the final layout of the leader, once', () => {
            me.presenter = true;
            layout = pin('a');
            input.click();
            assert.deepEqual(sent, [['start', pin('a')]]);
            followMe.update({ leader_id: 'me', leader_name: 'Me', target: layout });
            assert.equal(input.checked, true);

            layout = null;
            followMe.layoutChanged();
            clock.tick(50);
            layout = pin('b');
            followMe.layoutChanged();
            clock.tick(500);
            followMe.layoutChanged();
            clock.tick(500);
            assert.deepEqual(sent.slice(1), [['target', pin('b')]]);
        });

        it('participants follow, presenters do not, and nobody else sends its layout', () => {
            followMe.update({ leader_id: 'boss', leader_name: 'Boss', target: pin('a') });
            assert.deepEqual(applied.at(-1), pin('a'));
            assert.deepEqual(notices, ['Your view now follows Boss']);
            layout = pin('b');
            followMe.layoutChanged();
            clock.tick(500);
            assert.deepEqual(sent, []);

            me.presenter = true;
            followMe.sync();
            assert.equal(applied.at(-1), null);
            me.presenter = false;
            followMe.sync();
            assert.deepEqual(applied.at(-1), pin('a'));

            followMe.update({ leader_id: null, leader_name: '', target: null });
            assert.equal(applied.at(-1), null);
        });

        it('waits for a tile that is not in the room yet, then leaves my own changes alone', () => {
            tileReady = false;
            followMe.join({ leader_id: 'boss', leader_name: 'Boss', target: pin('late') });
            tileReady = true;
            followMe.tileAdded();
            clock.tick(500);
            assert.equal(applied.length, 2);
            followMe.tileAdded();
            clock.tick(500);
            assert.equal(applied.length, 2);
        });

        it('goes on leading after a reconnection, unless someone else leads', () => {
            me.presenter = true;
            followMe.update({ leader_id: 'me', leader_name: 'Me', target: null });
            me.id = 'me-2';
            followMe.join({ leader_id: 'me', leader_name: 'Me', target: null });
            assert.deepEqual(sent, [['start', null]]);
            followMe.join({ leader_id: 'other', leader_name: 'Other', target: null });
            assert.equal(sent.length, 1);
            assert.equal(input.checked, false);
        });
    });

    describe('view of the participants', () => {
        const client = read('public/js/client.js');
        const extract = (name) => {
            const start = client.indexOf(`function ${name}(`);
            assert.notEqual(start, -1, `${name} not found`);
            return client.slice(start, client.indexOf('\n}\n', start) + 3);
        };
        const target = (type, peer_id, kind = 'video') => ({ type, kind, peer_id });
        let window;
        let api;

        beforeEach(() => {
            const tile = (cls, wrap, media, pin, focus) =>
                `<div class="${cls}" id="${wrap}"><video id="${media}"></video><button id="${pin}"></button><button id="${focus}"></button></div>`;
            ({ window } = new JSDOM(
                `<div id="videoPinMediaContainer"></div><div id="videoMediaContainer">
                ${tile('Camera', 'myVideoWrap', 'myVideo', 'myVideoPinBtn', 'myVideoFocusMode')}
                ${tile('Camera', 'a_videoWrap', 'a___video', 'a_pinUnpin', 'a_focusMode')}
                ${tile('Screen', 'a_screenWrap', 'a___screen', 'a_screen_pinUnpin', 'a_screen_focusMode')}
                ${tile('Camera', 'b_videoWrap', 'b___video', 'b_pinUnpin', 'b_focusMode')}</div>`,
                { runScripts: 'outside-only' }
            ));
            window.eval(`
                var isMobileDevice = false, isHideMeActive = false, isHideALLVideosActive = false, isScreenStreaming = false;
                var isChatPinned = false, isCaptionPinned = false, dockedRoom = null, isVideoPinned = false;
                var isApplyingParticipantViewMode = false, isPinSoundMuted = false, isApplyingFocusMode = false;
                var pinnedVideoPlayerId = null, pinnedVideoPinButtonId = null, restorePinnedVideoToGrid = null;
                var participantViewRestoreTimer = null, focusedVideo = null, focusRestoreView = null;
                var participantViewMode = { value: 'grid' }, followMeView = null, myPeerId = 'me';
                var savedViews = [], restores = 0, sounds = 0, layoutChanges = 0;
                var roomFollowMe = { layoutChanged: () => layoutChanges++, tileAdded: () => {} };
                var videoMediaContainer = document.getElementById('videoMediaContainer');
                var videoPinMediaContainer = document.getElementById('videoPinMediaContainer');
                var getId = (id) => document.getElementById(id);
                var elemDisplay = (el, show, mode = 'flex') => (el.style.display = show ? mode : 'none');
                var setColor = () => {}, userLog = () => {}, adaptAspectRatio = () => {}, resizeVideoMedia = () => {};
                var playSound = () => sounds++;
                var scheduleParticipantViewRestore = () => restores++;
                var setParticipantViewMode = (mode) => savedViews.push(mode);
                var toggleVideoPin = () => {};
                ${[
                    'handleVideoPinUnpin',
                    'removeVideoPinMediaContainer',
                    'videoMediaContainerUnpin',
                    'handleVideoFocusMode',
                    'toggleVideoFocusMode',
                    'clearVideoFocusMode',
                    'runFocusPinChange',
                    'leavePinnedViewForFocus',
                    'restorePinnedViewAfterFocus',
                    'getFollowMeTarget',
                    'getFollowMeTile',
                    'applyFollowMeTarget',
                    'runFollowMeChange',
                ]
                    .map(extract)
                    .join('\n')}
                handleVideoPinUnpin('myVideo', 'myVideoPinBtn', 'myVideoWrap', 'myVideo');
                handleVideoPinUnpin('a___video', 'a_pinUnpin', 'a_videoWrap', 'a');
                handleVideoPinUnpin('a___screen', 'a_screen_pinUnpin', 'a_screenWrap', 'a', true);
                handleVideoPinUnpin('b___video', 'b_pinUnpin', 'b_videoWrap', 'b');
                for (const id of ['myVideo', 'a_', 'a_screen_', 'b_']) {
                    const btn = getId(id + (id === 'myVideo' ? 'FocusMode' : 'focusMode'));
                    handleVideoFocusMode(btn, btn.parentElement, btn.parentElement.querySelector('video'));
                }
                restores = 0;
                window.api = {
                    apply: applyFollowMeTarget,
                    current: getFollowMeTarget,
                    setHideMe: (value) => (isHideMeActive = value),
                    stats: () => ({ savedViews: savedViews.length, restores, sounds, layoutChanges }),
                };
            `);
            api = window.api;
        });

        afterEach(() => window.close());

        const click = (id) => window.document.getElementById(id).click();
        const current = () => api.current() && { ...api.current() };

        it('shows what the presenter pins or focuses, one after the other, then goes back to the grid', () => {
            for (const next of [
                target('pin', 'a'),
                target('pin', 'a', 'screen'),
                target('focus', 'b'),
                target('focus', 'a'),
                target('pin', 'b'),
                target('pin', 'me'),
                target('focus', 'me'),
            ]) {
                assert.equal(api.apply(next), true);
                assert.deepEqual(current(), next);
                assert.equal(
                    window.document.querySelectorAll('#videoPinMediaContainer > div').length,
                    +(next.type === 'pin')
                );
            }
            assert.equal(api.apply(null), true);
            assert.equal(current(), null);
            window.document.querySelectorAll('#videoMediaContainer > div').forEach((tile) => {
                assert.notEqual(tile.style.display, 'none');
            });
            const { savedViews, restores, sounds } = api.stats();
            assert.deepEqual({ savedViews, restores, sounds }, { savedViews: 0, restores: 1, sounds: 0 });
        });

        it('does not undo what I pinned myself', () => {
            click('b_pinUnpin');
            api.apply(null);
            assert.deepEqual(current(), target('pin', 'b'));

            api.apply(target('pin', 'a'));
            click('b_pinUnpin');
            api.apply(null);
            assert.deepEqual(current(), target('pin', 'b'));

            api.apply(target('focus', 'a'));
            api.apply(null);
            assert.deepEqual(current(), target('pin', 'b'), 'my pin comes back after the focus');
        });

        it('reports a missing tile, and leaves the previous one', () => {
            api.apply(target('pin', 'a'));
            assert.equal(api.apply(target('pin', 'missing')), false);
            assert.equal(current(), null);
        });

        it('keeps my video hidden, pinning instead of focusing', () => {
            api.setHideMe(true);
            assert.equal(api.apply(target('pin', 'me')), false);
            assert.equal(current(), null);
            api.apply(target('focus', 'a'));
            assert.deepEqual(current(), target('pin', 'a'));
        });

        it('tells the leader about every change', () => {
            for (const id of ['a_pinUnpin', 'b_pinUnpin', 'b_pinUnpin', 'a_focusMode', 'a_focusMode']) {
                const { layoutChanges } = api.stats();
                click(id);
                assert.ok(api.stats().layoutChanges > layoutChanges, id);
            }
        });
    });

    describe('server', function () {
        this.timeout(40000);

        let server;
        let peers = [];
        let room;
        let roomCount = 0;

        before(async () => {
            server = spawn(process.execPath, [path.join(ROOT, 'app/src/server.js')], {
                env: {
                    ...process.env,
                    PORT: String(PORT),
                    JWT_KEY: 'test-jwt-key-0123456789-abcdefghijklmnop',
                    HOST_PROTECTED: 'false',
                    HOST_USER_AUTH: 'false',
                    LOBBY_ENABLED: 'false',
                    NGROK_ENABLED: 'false',
                    SENTRY_ENABLED: 'false',
                    IP_LOOKUP_ENABLED: 'false',
                    OIDC_ENABLED: 'false',
                },
                stdio: 'ignore',
            });
            for (let i = 0; i < 100; i++) {
                try {
                    return await fetch(`http://localhost:${PORT}/`, { redirect: 'manual' });
                } catch {
                    await sleep(200);
                }
            }
            throw new Error('Server did not become ready in time');
        });

        after(() => server?.kill('SIGKILL'));

        beforeEach(() => (room = `follow-me-${++roomCount}`));

        afterEach(() => {
            peers.forEach((peer) => peer.socket.close());
            peers = [];
        });

        function join(name) {
            return new Promise((resolve, reject) => {
                const socket = io(`http://localhost:${PORT}`, { transports: ['websocket'], forceNew: true });
                const peer = { socket, name, states: [] };
                peers.push(peer);
                const timer = setTimeout(() => reject(new Error(`${name} did not join`)), 6000);
                socket.on('followMe', (data) => peer.states.push(data));
                socket.on('serverInfo', (data) => {
                    clearTimeout(timer);
                    peer.joined = data.follow_me;
                    resolve(peer);
                });
                socket.on('connect', () =>
                    socket.emit('join', {
                        channel: room,
                        channel_password: '',
                        peer_uuid: `uuid-${name}`,
                        peer_name: name,
                        peer_avatar: '',
                        peer_info: {},
                    })
                );
            });
        }

        async function send(peer, event, data) {
            peer.socket.emit(event, { room_id: room, peer_name: peer.name, peer_uuid: `uuid-${peer.name}`, ...data });
            await sleep(200);
        }

        const pin = (peer) => ({ type: 'pin', kind: 'video', peer_id: peer.socket.id });
        const none = { leader_id: null, leader_name: '', target: null };

        it('shares the view of the leader, also with who joins later', async () => {
            const host = await join('host');
            const guest = await join('guest');
            assert.deepEqual(guest.joined, none);

            await send(host, 'followMe', { action: 'start', target: null });
            await send(host, 'followMe', { action: 'target', target: { ...pin(guest), extra: 'x' } });
            const state = { leader_id: host.socket.id, leader_name: 'host', target: pin(guest) };
            assert.deepEqual(guest.states, [{ ...state, target: null }, state]);
            assert.deepEqual((await join('late')).joined, state);

            await send(host, 'followMe', {
                action: 'target',
                target: { type: 'pin', kind: 'video', peer_id: 'nobody' },
            });
            assert.equal(guest.states.at(-1).target, null);
            await send(host, 'followMe', { action: 'stop' });
            assert.deepEqual(guest.states.at(-1), none);
        });

        it('refuses participants, and presenters who are not leading', async () => {
            const host = await join('host');
            const second = await join('second');
            const guest = await join('guest');
            await send(guest, 'followMe', { action: 'start', target: null });
            assert.deepEqual(guest.states, [none]);
            assert.deepEqual(host.states, []);

            await send(host, 'presenterRole', { peer_id: second.socket.id, grant: true });
            await send(host, 'followMe', { action: 'start', target: null });
            await send(second, 'followMe', { action: 'target', target: pin(guest) });
            await send(second, 'followMe', { action: 'stop' });
            assert.equal(host.states.length, 1);

            await send(second, 'followMe', { action: 'start', target: pin(guest) });
            await send(host, 'followMe', { action: 'target', target: pin(host) });
            assert.equal(guest.states.at(-1).leader_name, 'second');
            assert.deepEqual(guest.states.at(-1).target, pin(guest));
        });

        it('stops when the leader leaves or is no longer presenter', async () => {
            const host = await join('host');
            const second = await join('second');
            const guest = await join('guest');
            await send(host, 'presenterRole', { peer_id: second.socket.id, grant: true });
            await send(second, 'followMe', { action: 'start', target: null });
            await send(host, 'presenterRole', { peer_id: second.socket.id, grant: false });
            assert.deepEqual(guest.states.at(-1), none);

            await send(host, 'followMe', { action: 'start', target: null });
            host.socket.close();
            await sleep(300);
            assert.equal(guest.states.length, 4);
            assert.deepEqual(guest.states.at(-1), none);
        });
    });
});
