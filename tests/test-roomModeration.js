'use strict';

// npx mocha tests/test-roomModeration.js

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawn } = require('child_process');
const { JSDOM } = require('jsdom');
const { io } = require('socket.io-client');
const RoomModeration = require('../app/src/roomModeration');

const PORT = 3097;
const BASE = `http://localhost:${PORT}`;
const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('room moderation', () => {
    describe('client', () => {
        const clientJs = read('public/js/client.js');
        let dom;
        let RoomModerationClient;
        let isPresenter;
        let sent;
        let notices;
        let moderation;

        function extract(name) {
            const match = clientJs.match(new RegExp(`(?:async )?function ${name}\\([\\s\\S]*?\\n}`));
            assert.ok(match, `${name} must exist in client.js`);
            return match[0];
        }

        beforeEach(() => {
            dom = new JSDOM(read('public/views/client.html'));
            const context = vm.createContext({ window: {}, Date });
            vm.runInContext(
                `${read('public/js/roomModeration.js')}\nglobalThis.RoomModeration = RoomModeration;`,
                context
            );
            RoomModerationClient = context.RoomModeration;
            isPresenter = false;
            sent = [];
            notices = [];
            moderation = new RoomModerationClient({
                switches: dom.window.document.querySelectorAll(
                    '#tabModerator [data-moderation-rule], #tabModerator [data-guest-rule]'
                ),
                send: ({ rule, status }) => sent.push([rule, status]),
                isPresenter: () => isPresenter,
                isPeerPresenter: (peerId) => peerId === 'host',
                notify: (type, text) => notices.push([type, text]),
            });
        });

        afterEach(() => dom.window.close());

        it('has one switch per server rule, synced with the rules and sending the changes', () => {
            const getRule = ({ dataset }) => dataset.guestRule || dataset.moderationRule;
            const isBlocked = (input) => (input.dataset.guestRule ? !input.checked : input.checked);
            assert.deepEqual(Array.from(moderation.switches, getRule).sort(), [...RoomModeration.RULES].sort());

            isPresenter = true;
            moderation.update({ rules: { screen_cant_share: true }, rule: 'screen_cant_share', status: true });
            assert.deepEqual(Array.from(moderation.switches.filter(isBlocked), getRule), ['screen_cant_share']);
            assert.deepEqual(notices, [], 'presenters see the switch, not a notice');

            const toggle = (selector) => {
                const input = dom.window.document.querySelector(selector);
                input.checked = !input.checked;
                input.dispatchEvent(new dom.window.Event('change'));
            };
            toggle('[data-moderation-rule="audio_start_muted"]');
            toggle('[data-guest-rule="chat_cant_use"]');
            assert.deepEqual(sent, [
                ['audio_start_muted', true],
                ['chat_cant_use', true],
            ]);
        });

        it('restricts participants only, with one notice for repeated attempts', () => {
            moderation.update({ rules: { chat_cant_publicly: true } });
            assert.equal(moderation.block('chat_cant_publicly'), true);
            assert.equal(moderation.block('chat_cant_publicly'), true);
            assert.equal(notices.length, 1);
            assert.equal(moderation.block('chat_cant_privately'), false);
            assert.equal(moderation.isPeerBlocked('chat_cant_publicly', 'guest'), true);
            assert.equal(moderation.isPeerBlocked('chat_cant_publicly', 'host'), false);

            isPresenter = true;
            assert.equal(moderation.block('chat_cant_publicly'), false);
        });

        it('tells the participants about restrictions, not about how the next ones join', () => {
            moderation.update({ rules: { audio_start_muted: true }, rule: 'audio_start_muted', status: true });
            assert.equal(notices.length, 0);
            moderation.update({ rules: { audio_cant_unmute: true }, rule: 'audio_cant_unmute', status: true });
            moderation.update({ rules: {}, rule: 'audio_cant_unmute', status: false });
            assert.deepEqual(notices, [
                ['info', 'The presenter does not allow participants to unmute'],
                ['info', 'You can unmute again'],
            ]);
        });

        function joinContext(rules) {
            moderation.update({ rules });
            const calls = [];
            const context = vm.createContext({
                roomModeration: moderation,
                isModerationJoinApplied: false,
                isCameraOffOnJoin: false,
                isPresenter,
                myAudioStatus: true,
                myVideoStatus: true,
                isScreenStreaming: true,
                audioBtn: {},
                videoBtn: {},
                userLog() {},
                handleAudio: (e, init, force) => calls.push(['audio', force]),
                handleVideo: async (e, init, force) => calls.push(['video', force]),
                toggleScreenSharing: async () => calls.push(['screen']),
            });
            vm.runInContext(extract('applyModerationOnJoin'), context);
            return { context, calls };
        }

        it('turns off what the rules require on join, but not again after a reconnection', async () => {
            const { context, calls } = joinContext({
                audio_start_muted: true,
                video_cant_unhide: true,
                screen_cant_share: true,
            });
            await context.applyModerationOnJoin();
            assert.deepEqual(calls, [['audio', false], ['video', false], ['screen']]);
            await context.applyModerationOnJoin();
            assert.equal(calls.length, 3);
        });

        it('leaves a presenter untouched on join', async () => {
            isPresenter = true;
            const { context, calls } = joinContext({ audio_start_muted: true, video_start_hidden: true });
            await context.applyModerationOnJoin();
            assert.deepEqual(calls, []);
        });

        it('lets a blocked participant stop, but not start, the screen sharing', async () => {
            moderation.update({ rules: { screen_cant_share: true } });
            const calls = [];
            const context = vm.createContext({
                roomModeration: moderation,
                isScreenStreaming: false,
                screenFpsSelect: { value: '30' },
                getScreenShareConstraints: () => ({}),
                setVideoPrivacyStatus() {},
                emitPeerStatus() {},
                updateScreenSharingUI() {},
                startScreenSharing: async () => calls.push('start'),
                stopScreenSharing: async () => calls.push('stop'),
                console,
            });
            vm.runInContext(extract('toggleScreenSharing'), context);
            await context.toggleScreenSharing();
            assert.deepEqual(calls, []);
            context.isScreenStreaming = true;
            await context.toggleScreenSharing();
            assert.deepEqual(calls, ['stop']);
        });

        it('keeps the camera off when the rules turn it off while it is still starting', async () => {
            let cameraStarted;
            const stopped = [];
            const statuses = [];
            const context = vm.createContext({
                roomModeration: moderation,
                useVideo: true,
                myVideoStatus: false,
                isScreenStreaming: false,
                localVideoMediaStream: 'old',
                videoSelect: { value: 'cam' },
                videoBtn: {},
                updateBackgroundControls() {},
                getVideoTrack: () => null,
                setMediaButtonsClass() {},
                stopVideoTracks: async (stream) => stopped.push(stream),
                changeLocalCamera: () =>
                    new Promise((resolve) => {
                        cameraStarted = () => {
                            context.localVideoMediaStream = 'new';
                            resolve();
                        };
                    }),
                setMyVideoStatus: (status) => statuses.push(status),
                screenReaderAccessibility: { announceMessage() {} },
            });
            vm.runInContext(extract('handleVideo'), context);
            const starting = context.handleVideo({}, false, true);
            await context.handleVideo({}, false, false);
            cameraStarted();
            await starting;
            assert.deepEqual(stopped, ['old', 'new']);
            assert.deepEqual(statuses, [false]);
        });

        it('hides the chat save to the participants, and to everyone when the server turns it off', () => {
            const saveBtn = dom.window.document.getElementById('msgerSaveBtn');
            const context = vm.createContext({
                roomModeration: moderation,
                buttons: { chat: { showSaveMessageBtn: true } },
                msgerSaveBtn: saveBtn,
                elemDisplay: (el, isShown, mode) => (el.style.display = isShown ? mode : 'none'),
                updateFileSharingTools() {},
                updateEditorSaveTools() {},
                updateWhiteboardSaveBtn() {},
                updateGuestFeatures() {},
            });
            vm.runInContext(`${extract('canSaveChat')}\n${extract('handleModeration')}`, context);
            const isShownWith = (status) => {
                context.handleModeration({ rules: { chat_cant_save: status } });
                return saveBtn.style.display !== 'none';
            };
            assert.equal(isShownWith(true), false);
            assert.equal(isShownWith(false), true);
            isPresenter = true;
            assert.equal(isShownWith(true), true);
            context.buttons.chat.showSaveMessageBtn = false;
            assert.equal(isShownWith(false), false);
        });

        it('hides the send file buttons and stops a running transfer when files are blocked', () => {
            const { document } = dom.window;
            const sent = [];
            let onLoad;
            const context = vm.createContext({
                document,
                console: { log() {} },
                roomModeration: moderation,
                msgerSaveBtn: {},
                canSaveChat: () => true,
                elemDisplay() {},
                updateEditorSaveTools() {},
                updateWhiteboardSaveBtn() {},
                updateGuestFeatures() {},
                sendFileInfo: {},
                sendFileDiv: {},
                sendProgress: {},
                sendFilePercentage: {},
                fileDataChannels: {},
                bytesToSize: String,
                chunkSize: 1,
                roomId: 'room',
                myPeerName: 'me',
                sendInProgress: false,
                fileToSend: { name: 'a.txt', size: 3, type: 'text/plain', slice() {} },
                FileReader: class {
                    addEventListener(event, handler) {
                        if (event === 'load') onLoad = handler;
                    }
                    readAsArrayBuffer() {}
                },
                chunks: [],
                peerTransport: { broadcast: ({ type }) => sent.push(type) },
            });
            const names = ['handleModeration', 'updateFileSharingTools', 'sendFileData', 'stopSendingFile'];
            vm.runInContext(`${names.map(extract).join('\n')}\nfunction sendFSData(d) { chunks.push(d); }`, context);
            const isBlocked = () => document.body.classList.contains('file-sharing-blocked');
            const sendChunk = () => onLoad({ target: { result: { byteLength: 1 } } });

            context.sendFileData('all', true);
            sendChunk();
            context.handleModeration({ rules: { files_cant_share: true } });
            assert.equal(isBlocked(), true);
            sendChunk();
            assert.equal(context.chunks.length, 1);
            assert.equal(context.sendInProgress, false);
            assert.deepEqual(sent, ['fileAbort']);

            isPresenter = true;
            context.updateFileSharingTools();
            assert.equal(isBlocked(), false);
        });

        it('blocks saving and copying the shared editor for the participants only', async () => {
            const { window } = dom;
            const { document } = window;
            const root = document.createElement('div');
            root.innerHTML = '<p>shared text</p>';
            const chat = document.createElement('p');
            chat.textContent = 'chat';
            document.body.append(chat, root);
            const copied = [];
            const saved = [];
            const editorCopyBtn = document.getElementById('editorCopyBtn');
            const editorSaveBtn = document.getElementById('editorSaveBtn');
            const context = vm.createContext({
                window,
                roomModeration: moderation,
                roomEditor: {
                    quill: { root },
                    getText: () => 'shared text',
                    getHTML: () => '<p>shared text</p>',
                    isEmpty: () => false,
                },
                editorIsOpen: true,
                getId: (id) => document.getElementById(id),
                editorDropdownMenu: document.getElementById('editorDropdownMenu'),
                editorDropDownMenuBtn: document.getElementById('editorDropDownMenuBtn'),
                editorCopyBtn,
                editorSaveBtn,
                msgerSaveBtn: {},
                Blob,
                canSaveChat: () => true,
                elemDisplay: (el, isShown, mode) => el.style && (el.style.display = isShown ? mode : 'none'),
                updateFileSharingTools() {},
                updateWhiteboardSaveBtn() {},
                updateGuestFeatures() {},
                getDataTimeString: () => '',
                saveBlobToFile: (blob, name) => saved.push(name),
                copyTextToClipboard: async (text) => copied.push(text),
                msgPopup() {},
                userLog() {},
            });
            const names = [
                'handleModeration',
                'isEditorSaveBlocked',
                'updateEditorSaveTools',
                'updateEditorMenu',
                'handleEditorCopyEvent',
                'copyEditorText',
                'saveEditorContent',
            ];
            vm.runInContext(names.map(extract).join('\n'), context);
            // In the header and in the menu of a narrow editor
            const tools = ['editorCopyBtn', 'editorSaveBtn'].flatMap((id) => [
                document.getElementById(id),
                document.querySelector(`[data-editor-action="${id}"]`),
            ]);
            const isHidden = () => tools.every((btn) => btn.style.display === 'none');
            const isPrevented = (type, target) => {
                const event = new window.Event(type, { bubbles: true, cancelable: true });
                document.addEventListener(type, context.handleEditorCopyEvent, true);
                target.dispatchEvent(event);
                document.removeEventListener(type, context.handleEditorCopyEvent, true);
                return event.defaultPrevented;
            };

            context.handleModeration({ rules: { editor_cant_save: true } });
            await context.copyEditorText();
            context.saveEditorContent();
            assert.equal(isHidden(), true);
            assert.deepEqual([copied.length, saved.length, notices.length], [0, 0, 1]);
            for (const type of ['copy', 'cut', 'dragstart']) assert.equal(isPrevented(type, root.firstChild), true);

            // Outside of the editor only a selection that includes it is blocked
            window.getSelection().selectAllChildren(chat);
            assert.equal(isPrevented('copy', chat), false);
            window.getSelection().selectAllChildren(document.body);
            assert.equal(isPrevented('copy', chat), true);
            assert.equal(isPrevented('dragstart', chat), false);

            // A private note belongs to who writes it
            context.roomEditor.isPrivate = true;
            context.updateEditorSaveTools();
            assert.equal(isHidden(), false);
            assert.equal(isPrevented('copy', root.firstChild), false);
            context.roomEditor.isPrivate = false;

            isPresenter = true;
            context.updateEditorSaveTools();
            await context.copyEditorText();
            context.saveEditorContent();
            assert.equal(isHidden(), false);
            assert.equal(isPrevented('copy', root.firstChild), false);
            assert.deepEqual([copied.length, saved.length], [1, 1]);
        });

        it('blocks saving the whiteboard for the participants only', () => {
            const saved = [];
            const whiteboardSaveBtn = dom.window.document.getElementById('whiteboardSaveBtn');
            const context = vm.createContext({
                roomModeration: moderation,
                whiteboardSaveBtn,
                msgerSaveBtn: {},
                canSaveChat: () => true,
                elemDisplay: (el, isShown, mode) => el.style && (el.style.display = isShown ? mode : 'none'),
                updateFileSharingTools() {},
                updateEditorSaveTools() {},
                updateGuestFeatures() {},
                wbIsExporting: false,
                wbGetBoardRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
                wbGetContentRect: () => null,
                wbCanvas: { getZoom: () => 1, viewportTransform: [1, 0, 0, 1, 0, 0], toDataURL: () => 'data:' },
                getDataTimeString: () => '',
                saveDataToFile: (dataURL, name) => saved.push(name),
                playSound() {},
            });
            const names = ['handleModeration', 'updateWhiteboardSaveBtn', 'wbCanvasSaveImg'];
            vm.runInContext(names.map(extract).join('\n'), context);
            const isHidden = () => whiteboardSaveBtn.style.display === 'none';

            context.handleModeration({ rules: { whiteboard_cant_save: true } });
            context.wbCanvasSaveImg();
            assert.equal(isHidden(), true);
            assert.deepEqual([saved.length, notices.length], [0, 1]);

            isPresenter = true;
            context.updateWhiteboardSaveBtn();
            context.wbCanvasSaveImg();
            assert.equal(isHidden(), false);
            assert.equal(saved.length, 1);

            isPresenter = false;
            context.handleModeration({ rules: { whiteboard_cant_save: false } });
            context.wbCanvasSaveImg();
            assert.equal(isHidden(), false);
            assert.equal(saved.length, 2);
        });

        it('drops the chat messages of restricted peers on the receiver', () => {
            moderation.update({ rules: { chat_cant_publicly: true } });
            const shown = [];
            const context = vm.createContext({
                roomModeration: moderation,
                allPeers: { guest: { peer_name: 'guest' }, host: { peer_name: 'host' } },
                myPeerName: 'me',
                filterXSS: (value) => (value ? String(value) : ''),
                isChatMessageAlreadyReceived: () => false,
                isChatRoomVisible: true,
                isChatPinned: false,
                isChatKeptClosed: () => false,
                chatOnVideo: { isOn: () => false },
                isConversationCurrentlyVisible: () => true,
                setPeerChatAvatarImgName() {},
                leftChatAvatar: '',
                appendMessage: (from, img, side, msg) => shown.push([from, msg]),
                speechInMessages: false,
                playSound() {},
                screenReaderAccessibility: { announceMessage() {} },
                console: { log() {} },
            });
            const names = ['getChatModerationRule', 'isPeerChatBlocked', 'handleDataChannelChat'];
            vm.runInContext(names.map(extract).join('\n'), context);
            context.handleDataChannelChat({ to: 'toAll', msg: 'spam', privateMsg: false }, 'guest');
            context.handleDataChannelChat({ to: 'toAll', msg: 'hello', privateMsg: false }, 'host');
            context.handleDataChannelChat({ to: 'me', msg: 'psst', privateMsg: true }, 'guest');
            assert.deepEqual(shown, [
                ['host', 'hello'],
                ['guest', 'psst'],
            ]);

            // The whole chat is off for me: nothing is shown, not even from the presenters
            moderation.update({ rules: { chat_cant_use: true } });
            context.handleDataChannelChat({ to: 'toAll', msg: 'hidden', privateMsg: false }, 'host');
            assert.equal(shown.length, 2);
        });
    });

    describe('server', function () {
        this.timeout(60000);

        let serverProcess;
        const sockets = [];

        async function join(room, name) {
            const socket = io(BASE, { transports: ['websocket'], reconnection: false, forceNew: true });
            sockets.push(socket);
            await new Promise((resolve, reject) => {
                socket.once('connect', resolve);
                socket.once('connect_error', reject);
            });
            const joined = waitFor(socket, 'serverInfo');
            socket.emit('join', {
                channel: room,
                channel_password: '',
                peer_uuid: `${name}-uuid`,
                peer_name: name,
                peer_avatar: '',
                peer_video: false,
                peer_audio: false,
                peer_video_status: false,
                peer_audio_status: false,
                peer_screen_status: false,
                peer_hand_status: false,
                peer_rec_status: false,
                peer_privacy_status: false,
                peer_info: {},
            });
            const info = await joined;
            assert.ok(info, `${name} must join ${room}`);
            const as = (data) => ({ room_id: room, peer_name: name, peer_uuid: `${name}-uuid`, ...data });
            return { socket, info, emit: (event, data) => socket.emit(event, as(data)) };
        }

        function waitFor(socket, event, predicate = () => true, timeoutMs = 1500) {
            return new Promise((resolve) => {
                const done = (data) => {
                    clearTimeout(timer);
                    socket.off(event, handler);
                    resolve(data);
                };
                const handler = (data) => predicate(data) && done(data);
                const timer = setTimeout(() => done(null), timeoutMs);
                socket.on(event, handler);
            });
        }

        async function setRule(host, guest, rule, status) {
            const changed = waitFor(guest.socket, 'moderation', (data) => data.rule === rule);
            host.emit('moderation', { rule, status });
            return await changed;
        }

        before(async () => {
            serverProcess = spawn(process.execPath, [path.join(ROOT, 'app/src/server.js')], {
                env: {
                    ...process.env,
                    PORT: String(PORT),
                    JWT_KEY: 'test-jwt-key-0123456789-abcdefghijklmnop',
                    HOST_PROTECTED: 'false',
                    HOST_USER_AUTH: 'false',
                    NGROK_ENABLED: 'false',
                    SENTRY_ENABLED: 'false',
                    IP_LOOKUP_ENABLED: 'false',
                    OIDC_ENABLED: 'false',
                    LOBBY_ENABLED: 'false',
                },
                stdio: ['ignore', 'ignore', 'ignore'],
            });
            for (let i = 0; i < 100; i++) {
                try {
                    await fetch(`${BASE}/`, { redirect: 'manual' });
                    return;
                } catch (err) {
                    await sleep(200);
                }
            }
            throw new Error('Server did not become ready in time');
        });

        after(() => {
            sockets.forEach((socket) => socket.close());
            serverProcess?.kill('SIGKILL');
        });

        it('shares the rules with the room and who joins later, until the room is empty', async () => {
            const room = 'moderation-share';
            const host = await join(room, 'host');
            const guest = await join(room, 'guest');
            assert.ok(Object.values(host.info.moderation).every((status) => status === false));

            const confirmed = waitFor(host.socket, 'moderation');
            const data = await setRule(host, guest, 'audio_start_muted', true);
            assert.equal(data.status, true);
            assert.equal(data.rules.audio_start_muted, true);
            assert.equal((await confirmed).rules.audio_start_muted, true);

            const late = await join(room, 'late');
            assert.equal(late.info.moderation.audio_start_muted, true);

            [host, guest, late].forEach(({ socket }) => socket.close());
            await sleep(300);
            const next = await join(room, 'next');
            assert.equal(next.info.moderation.audio_start_muted, false);
        });

        it('only accepts valid rules from the presenters', async () => {
            const room = 'moderation-guard';
            const host = await join(room, 'host');
            const guest = await join(room, 'guest');

            const changed = waitFor(host.socket, 'moderation', () => true, 800);
            const reverted = waitFor(guest.socket, 'moderation');
            guest.emit('moderation', { rule: 'screen_cant_share', status: true });
            assert.equal((await reverted).rules.screen_cant_share, false);
            guest.emit('moderation', {
                peer_name: 'host',
                peer_uuid: 'host-uuid',
                rule: 'screen_cant_share',
                status: true,
            });
            assert.equal(await changed, null);

            const invalid = waitFor(guest.socket, 'moderation', () => true, 800);
            host.emit('moderation', { rule: '__proto__', status: true });
            host.emit('moderation', { rule: 'screen_cant_share', status: 'yes' });
            assert.equal(await invalid, null);
        });

        it('blocks polls and quizzes of the participants', async () => {
            const room = 'moderation-polls';
            const host = await join(room, 'host');
            const guest = await join(room, 'guest');
            await setRule(host, guest, 'polls_cant_create', true);

            const poll = { action: 'create', question: 'Q?', options: ['a', 'b'] };
            const pollError = waitFor(guest.socket, 'poll', (data) => data.action === 'error');
            guest.emit('poll', poll);
            assert.match((await pollError).message, /polls or quizzes/);

            const quizError = waitFor(guest.socket, 'quiz', (data) => data.action === 'error');
            guest.emit('quiz', { action: 'create' });
            assert.match((await quizError).message, /polls or quizzes/);

            const created = waitFor(guest.socket, 'poll', (data) => data.action === 'update');
            host.emit('poll', poll);
            assert.ok(await created);
        });

        it('blocks files and shared media of the participants, each with its own rule', async () => {
            const room = 'moderation-media';
            const host = await join(room, 'host');
            const guest = await join(room, 'guest');
            const file = { broadcast: true, file: { fileName: 'a.txt', fileSize: 1, fileType: 'text/plain' } };
            const video = { video_action: 'open', video_src: 'https://example.com/a.mp4', broadcast: true };
            const share = async (from, to) => {
                const received = ['fileInfo', 'videoPlayer'].map((event) => waitFor(to.socket, event, () => true, 800));
                from.emit('fileInfo', file);
                from.emit('videoPlayer', video);
                return (await Promise.all(received)).map(Boolean);
            };

            await setRule(host, guest, 'files_cant_share', true);
            assert.deepEqual(await share(guest, host), [false, true]);
            assert.deepEqual(await share(host, guest), [true, true]);

            await setRule(host, guest, 'media_cant_sharing', true);
            assert.deepEqual(await share(guest, host), [false, false]);

            await setRule(host, guest, 'files_cant_share', false);
            assert.deepEqual(await share(guest, host), [true, false]);
        });
    });
});
