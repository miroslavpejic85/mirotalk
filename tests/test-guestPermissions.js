'use strict';

// npx mocha tests/test-guestPermissions.js

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawn } = require('child_process');
const { JSDOM } = require('jsdom');
const { io } = require('socket.io-client');
const { FeaturePolicy, FEATURES } = require('../app/src/featurePolicy');
const { PRESETS, parseGuestPermissions } = require('../app/src/guestPermissions');
const { AiAccess } = require('../app/src/aiAccess');
const RoomModeration = require('../app/src/roomModeration');
const RoomBreakouts = require('../app/src/roomBreakouts');

const PORT = 3123;
const BASE = `http://localhost:${PORT}`;
const API_SECRET = 'guest_permissions_secret';
const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('guest permissions', () => {
    describe('feature policy', () => {
        it('locks the rules set in the .env, and a typo never opens a feature', () => {
            const policy = new FeaturePolicy(
                { chat: 'off' },
                {
                    POLICY_FILE_SHARING: 'ON',
                    POLICY_POLLS: 'false',
                    POLICY_EDITOR: 'nobody',
                    POLICY_MEDIA_SHARING: 'host',
                }
            );
            assert.deepEqual(policy.rules, {
                chat_cant_use: 'off',
                files_cant_share: 'on',
                polls_cant_use: 'off',
                editor_cant_use: 'presenters',
            });
            assert.deepEqual(policy.invalid, [{ env: 'POLICY_EDITOR', value: 'nobody' }]);
        });

        it('documents every feature in the .env template and in the config template', () => {
            const env = read('.env.template');
            const config = read('app/src/config.template.js');
            for (const [feature, { env: key }] of Object.entries(FEATURES)) {
                // MiroTalk Admin builds its page from this format
                assert.match(env, new RegExp(`^${key}=host +# .+ \\(host\\|on\\|presenters\\|off\\)$`, 'm'));
                assert.ok(config.includes(`${feature}: process.env.${key},`), feature);
            }
        });

        it('takes the AI access away from the presenters', () => {
            const presenter = { id: 'a', isPresenter: true };
            const access = new AiAccess({}, new FeaturePolicy({ aiChat: 'off' }, {}).getAiMode());
            assert.equal(access.setMode('room', 'chatGPT', 'everyone'), false);
            assert.equal(access.getDenial('room', 'chatGPT', presenter), 'server');
            const { mode, canManage, isLocked } = access.getState('room', presenter, []).chatGPT;
            assert.deepEqual({ mode, canManage, isLocked }, { mode: 'nobody', canManage: false, isLocked: true });
        });
    });

    describe('room rules', () => {
        afterEach(() => {
            RoomModeration.setPolicy(new FeaturePolicy({}, {}));
            RoomBreakouts.reset();
            ['main', 'side'].forEach(RoomModeration.clear);
        });

        it('keeps what the server locked, whatever a presenter or a preset asks', () => {
            RoomModeration.setPolicy(new FeaturePolicy({ files: 'on', chat: 'off' }, {}));
            assert.equal(RoomModeration.set('main', 'files_cant_share', true), false);
            assert.equal(RoomModeration.setAll('main', { files_cant_share: true, snapshot_cant_take: true }), true);
            const { files_cant_share, chat_cant_use, snapshot_cant_take } = RoomModeration.get('main');
            assert.deepEqual([files_cant_share, chat_cant_use, snapshot_cant_take], [false, true, true]);
            assert.equal(RoomModeration.isOff('chat_cant_use'), true);
        });

        it('applies nothing when one rule of a group is not valid', () => {
            for (const rules of [{ chat_cant_use: true, nope: true }, { chat_cant_use: 'yes' }, [], {}, null]) {
                assert.equal(RoomModeration.setAll('main', rules), false);
            }
            assert.equal(RoomModeration.isActive('main', 'chat_cant_use'), false);
        });

        it('sets the starting rules once, never over the choices of the presenters', () => {
            assert.equal(RoomModeration.start('main', { chat_cant_use: true }), true);
            RoomModeration.set('main', 'chat_cant_use', false);
            assert.equal(RoomModeration.start('main', { chat_cant_use: true }), false);
            assert.equal(RoomModeration.isActive('main', 'chat_cant_use'), false);
        });

        it('keeps the rules of the main room in a breakout room left open after the session', () => {
            RoomModeration.set('main', 'chat_cant_use', true);
            RoomModeration.copy('main', 'side');
            assert.equal(RoomModeration.start('side', { chat_cant_use: false }), false);
            assert.equal(RoomModeration.isActive('side', 'chat_cant_use'), true);
        });

        it('follows the main room in the breakout rooms, except for microphone and camera', () => {
            RoomModeration.setAll('main', { chat_cant_use: true, audio_cant_unmute: true });
            const { session } = RoomBreakouts.create('main', { rooms: ['A', 'B'] });
            const { id } = session.rooms[0];
            assert.equal(RoomModeration.isActive(id, 'chat_cant_use'), true);
            assert.equal(RoomModeration.isActive(id, 'audio_cant_unmute'), false);

            RoomModeration.set(id, 'files_cant_share', true);
            assert.equal(RoomModeration.isActive(session.rooms[1].id, 'files_cant_share'), true);

            RoomModeration.copy('main', id);
            RoomBreakouts.end('main');
            assert.equal(RoomModeration.isActive(id, 'chat_cant_use'), true);
            RoomModeration.clear(id);
        });
    });

    describe('token permissions', () => {
        it('turns names and presets into rules, the single choices win', () => {
            assert.deepEqual(parseGuestPermissions({ chat: false, screen: true }), {
                rules: { chat_cant_use: true, screen_cant_share: false },
            });
            const { rules } = parseGuestPermissions({ preset: 'webinar', screen: true });
            assert.equal(rules.screen_cant_share, false);
            assert.equal(rules.audio_cant_unmute, true);
        });

        it('refuses what it does not know', () => {
            for (const input of ['party', { preset: 'constructor' }, { chats: false }, { chat: 'no' }, [], 1]) {
                assert.ok(parseGuestPermissions(input).error, JSON.stringify(input));
            }
        });
    });

    describe('client', () => {
        const clientJs = read('public/js/client.js');
        let dom;
        let moderation;
        let presets;
        let isPresenter;
        let sent;
        let saved;
        let createModeration;

        beforeEach(() => {
            dom = new JSDOM(read('public/views/client.html'));
            const { document } = dom.window;
            const context = vm.createContext({ window: {}, Date });
            vm.runInContext(
                `${read('public/js/roomModeration.js')}\nObject.assign(globalThis, { RoomModeration, MODERATION_PRESETS });`,
                context
            );
            presets = context.MODERATION_PRESETS;
            isPresenter = true;
            sent = [];
            saved = null;
            createModeration = (previous) =>
                new context.RoomModeration({
                    saved: previous,
                    save: (rules) => (saved = { ...rules }),
                    switches: document.querySelectorAll('#tabModerator :is([data-moderation-rule], [data-guest-rule])'),
                    presetSelect: document.getElementById('guestPresetSelect'),
                    presetHints: document.querySelectorAll('#guestPresetRow [data-guest-preset]'),
                    lockedHint: document.getElementById('guestPresetLockedHint'),
                    send: (change) => sent.push(change),
                    isPresenter: () => isPresenter,
                    isPeerPresenter: () => true,
                    notify() {},
                });
            moderation = createModeration();
        });

        afterEach(() => dom.window.close());

        it('has the same presets as the server', () => {
            assert.deepEqual(JSON.parse(JSON.stringify(presets)), PRESETS);
        });

        it('applies a preset at once and recognizes the current one', () => {
            const select = dom.window.document.getElementById('guestPresetSelect');
            moderation.update({ rules: {} });
            assert.equal(select.value, 'open');
            select.value = 'private';
            select.dispatchEvent(new dom.window.Event('change'));
            const { rules } = sent[0];
            assert.equal(rules.recording_cant_start, true);
            assert.equal(rules.chat_cant_use, false);
            assert.equal('audio_start_muted' in rules, false);

            moderation.update({ rules });
            assert.equal(select.value, 'private');
            moderation.update({ rules: { ...rules, chat_cant_use: true } });
            assert.equal(select.value, 'custom');
        });

        it('shows what the server locked and blocks the presenters too when it is off', () => {
            const { document } = dom.window;
            const getSwitch = (rule) => document.querySelector(`[data-guest-rule="${rule}"]`);
            moderation.setPolicy({ chat_cant_use: 'off', polls_cant_use: 'presenters' });
            moderation.update({ rules: { chat_cant_use: true, polls_cant_use: true } });
            assert.equal(getSwitch('chat_cant_use').disabled, true);
            assert.equal(getSwitch('files_cant_share').disabled, false);
            assert.match(getSwitch('chat_cant_use').closest('tr').textContent, /Turned off for everyone/);
            assert.match(getSwitch('polls_cant_use').closest('tr').textContent, /Managed by your administrator/);
            assert.equal(document.getElementById('guestPresetSelect').value, 'open', 'locked rules are ignored');

            assert.equal(moderation.isBlocked('chat_cant_use'), true);
            assert.equal(moderation.isPeerBlocked('chat_cant_use', 'host'), true);
            assert.equal(moderation.isBlocked('polls_cant_use'), false);
        });

        it('remembers my choices, except for what the server locked, and sends them when I join as presenter', () => {
            const input = dom.window.document.querySelector('[data-guest-rule="files_cant_share"]');
            input.checked = false;
            input.dispatchEvent(new dom.window.Event('change'));
            moderation.update({ rules: { chat_cant_use: true }, rule: 'chat_cant_use', status: true });
            assert.deepEqual(saved, { files_cant_share: true }, 'the choices of another presenter are not mine');

            moderation = createModeration({ files_cant_share: true, snapshot_cant_take: true });
            moderation.setPolicy({ snapshot_cant_take: 'on' });
            moderation.applyPreset('open');
            assert.equal(saved.files_cant_share, false);
            assert.equal(saved.snapshot_cant_take, true);

            sent = [];
            moderation = createModeration({ audio_start_muted: true, old_rule: true });
            isPresenter = false;
            moderation.restore();
            assert.equal(sent.length, 0);
            isPresenter = true;
            moderation.restore();
            assert.equal(sent[0].initial, true);
            assert.deepEqual(Object.keys(sent[0].rules).sort(), [...RoomModeration.RULES].sort());
            assert.deepEqual(
                Object.keys(sent[0].rules).filter((rule) => sent[0].rules[rule]),
                ['audio_start_muted']
            );
        });

        it('does not send the chat and the transcripts to who can not use them', async () => {
            const { sendToDataChannel, delivered } = (() => {
                const delivered = [];
                const channel = (id) => ({ readyState: 'open', send: () => delivered.push(id) });
                const context = vm.createContext({
                    chatDataChannels: { guest: channel('guest'), host: channel('host') },
                    thereArePeerConnections: () => true,
                    roomModeration: {
                        isPeerBlocked: (rule, peerId) => rule === 'chat_cant_use' && peerId === 'guest',
                    },
                });
                const rules = clientJs.match(/const dataChannelRules = [\s\S]*?\n}\);/)[0];
                const fn = clientJs.match(/async function sendToDataChannel\([\s\S]*?\n}/)[0];
                vm.runInContext(`${rules}\n${fn}\nglobalThis.sendToDataChannel = sendToDataChannel;`, context);
                return { sendToDataChannel: context.sendToDataChannel, delivered };
            })();
            await sendToDataChannel({ type: 'chat' });
            await sendToDataChannel({ type: 'micVolume' });
            assert.deepEqual(delivered, ['host', 'guest', 'host']);
        });

        it('hides elements that exist in the page', () => {
            const css = read('public/css/client.css');
            const block = css.slice(
                css.indexOf('/* Moderation: what I can'),
                css.indexOf('/* Only the participants list')
            );
            const isCreatedLater = (id) => id === 'chatgpt_pMsgDiv';
            const ids = [...block.matchAll(/#([\w-]+)/g)].map(([, id]) => id).filter((id) => !isCreatedLater(id));
            assert.ok(ids.length > 10);
            for (const id of ids) assert.ok(dom.window.document.getElementById(id), id);
        });
    });

    describe('server', function () {
        this.timeout(60000);

        let serverProcess;
        const sockets = [];

        function waitFor(socket, event, predicate = () => true, timeoutMs = 1000) {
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

        async function join(room, name, data = {}) {
            const socket = io(BASE, { transports: ['websocket'], reconnection: false, forceNew: true });
            sockets.push(socket);
            await new Promise((resolve, reject) => {
                socket.once('connect', resolve);
                socket.once('connect_error', reject);
            });
            const joined = waitFor(socket, 'serverInfo', undefined, 3000);
            socket.emit('join', {
                channel: room,
                channel_password: '',
                peer_uuid: `${name}-uuid`,
                peer_name: name,
                peer_avatar: '',
                peer_info: {},
                peer_hand_status: false,
                ...data,
            });
            const info = await joined;
            assert.ok(info, `${name} must join ${room}`);
            const as = (data) => ({ room_id: room, peer_name: name, peer_uuid: `${name}-uuid`, ...data });
            return { socket, info, emit: (event, data) => socket.emit(event, as(data)) };
        }

        async function api(endpoint, body) {
            const response = await fetch(`${BASE}/api/v1/${endpoint}`, {
                method: 'POST',
                headers: { authorization: API_SECRET, 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            return { status: response.status, data: await response.json() };
        }

        before(async () => {
            serverProcess = spawn(process.execPath, [path.join(ROOT, 'app/src/server.js')], {
                env: {
                    ...process.env,
                    PORT: String(PORT),
                    JWT_KEY: 'test-jwt-key-0123456789-abcdefghijklmnop',
                    HOST_PROTECTED: 'false',
                    HOST_USER_AUTH: 'false',
                    HOST_USERS: JSON.stringify([
                        { username: 'alice', password: 'Str0ng-Passw0rd!', allowed_rooms: ['*'] },
                    ]),
                    NGROK_ENABLED: 'false',
                    SENTRY_ENABLED: 'false',
                    IP_LOOKUP_ENABLED: 'false',
                    OIDC_ENABLED: 'false',
                    LOBBY_ENABLED: 'false',
                    API_KEY_SECRET: API_SECRET,
                    API_DISABLED: '[]',
                    POLICY_RAISE_HAND: 'off',
                    POLICY_FILE_SHARING: 'on',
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

        it('stops what a participant can not use, not the presenters', async () => {
            const host = await join('guest-relays', 'host');
            const guest = await join('guest-relays', 'guest');
            const changed = waitFor(guest.socket, 'moderation', (data) => data.preset);
            host.emit('moderation', {
                rules: { reactions_cant_send: true, transcription_cant_use: true, whiteboard_cant_use: true },
            });
            assert.equal((await changed).rules.reactions_cant_send, true);

            const send = async (from, to) => {
                const events = ['message', 'caption', 'whiteboardObject'];
                const received = events.map((event) => waitFor(to.socket, event, undefined, 500));
                from.emit('message', { type: 'roomEmoji', emoji: '👍', shortcodes: ':+1:' });
                from.emit('caption', { action: 'start', data: {} });
                from.emit('whiteboardObject', { action: 'remove', object_id: 'o1' });
                return (await Promise.all(received)).map(Boolean);
            };
            assert.deepEqual(await send(guest, host), [false, false, false]);
            assert.deepEqual(await send(host, guest), [true, true, true]);

            const whisper = await new Promise((resolve) =>
                guest.socket.emit('getWhisperTranscription', { room_id: 'guest-relays', audio: 'AAAA' }, resolve)
            );
            assert.match(whisper.error, /not allowed/);
        });

        it('hides the polls and gives them back', async () => {
            const host = await join('guest-polls', 'host');
            const guest = await join('guest-polls', 'guest');
            const created = waitFor(guest.socket, 'poll', (data) => data.action === 'update');
            host.emit('poll', { action: 'create', question: 'Q?', options: ['a', 'b'] });
            const { poll } = await created;

            const toggle = async (status) => {
                const list = waitFor(guest.socket, 'poll', (data) => data.action === 'list');
                host.emit('moderation', { rule: 'polls_cant_use', status });
                return (await list).polls.length;
            };
            assert.equal(await toggle(true), 0);
            await sleep(150);
            const refused = waitFor(guest.socket, 'poll', (data) => data.action === 'error');
            const leaked = waitFor(guest.socket, 'poll', (data) => data.action === 'update', 500);
            guest.emit('poll', { action: 'vote', poll_id: poll.id, option: 0 });
            host.emit('poll', { action: 'vote', poll_id: poll.id, option: 1 });
            assert.ok(await refused);
            assert.equal(await leaked, null);
            assert.equal(await toggle(false), 1);
        });

        it('enforces the policy on the presenters too', async () => {
            const host = await join('guest-policy', 'host');
            const guest = await join('guest-policy', 'guest', { peer_hand_status: true });
            assert.deepEqual(host.info.moderation_policy, { hand_cant_raise: 'off', files_cant_share: 'on' });
            assert.equal(host.info.moderation.hand_cant_raise, true);

            const raised = waitFor(guest.socket, 'peerStatus', undefined, 500);
            host.emit('peerStatus', { element: 'hand', status: true });
            assert.equal(await raised, null);

            const reverted = waitFor(host.socket, 'moderation');
            host.emit('moderation', { rule: 'files_cant_share', status: true });
            assert.equal((await reverted).rules.files_cant_share, false);
        });

        it('starts a room with the saved rules of its first presenter, without telling a preset was chosen', async () => {
            const room = 'guest-saved';
            const host = await join(room, 'host');
            const guest = await join(room, 'guest');
            const send = async (from, data) => {
                const changed = waitFor(guest.socket, 'moderation', undefined, 500);
                from.emit('moderation', data);
                return await changed;
            };
            assert.equal(
                await send(guest, { rules: { chat_cant_use: true }, initial: true }).then((d) => d.rules.chat_cant_use),
                false
            );

            const started = await send(host, { rules: { chat_cant_use: true, files_cant_share: true }, initial: true });
            assert.equal(started.rules.chat_cant_use, true);
            assert.equal(started.rules.files_cant_share, false, 'the policy wins');
            assert.equal('preset' in started, false);

            assert.equal(await send(host, { rules: { chat_cant_use: false }, initial: true }), null);
            const late = await join(room, 'late');
            assert.equal(late.info.moderation.chat_cant_use, true);
        });

        it('starts a room with the permissions of the API token', async () => {
            const user = { username: 'alice', password: 'Str0ng-Passw0rd!' };
            assert.equal((await api('token', { ...user, permissions: { chats: false } })).status, 400);
            assert.equal((await api('join', { room: 'x', token: { ...user, permissions: 'party' } })).status, 400);

            const { data } = await api('token', {
                ...user,
                presenter: true,
                permissions: { chat: false, files: false },
            });
            const host = await join('guest-token', 'alice', { peer_token: data.token });
            assert.equal(host.info.moderation.chat_cant_use, true);
            assert.equal(host.info.moderation.files_cant_share, false, 'the policy wins');

            const changed = waitFor(host.socket, 'moderation', (change) => change.rule === 'chat_cant_use');
            host.emit('moderation', { rule: 'chat_cant_use', status: false });
            await changed;
            const guest = await join('guest-token', 'bob', { peer_token: data.token });
            assert.equal(guest.info.moderation.chat_cant_use, false, 'the choice of the presenter stays');
        });
    });
});
