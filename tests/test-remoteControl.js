'use strict';

// npx mocha tests/test-remoteControl.js

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const jwt = require('jsonwebtoken');
const { JSDOM } = require('jsdom');
const { io } = require('socket.io-client');
const {
    fromEnv,
    resolveSettings,
    resolveSetupConfig,
    createSetupToken,
    isSetupTokenValid,
    buildImportString,
    renderSetupPage,
} = require('../app/src/remoteControl');
const { getJwtKeys } = require('../app/src/jwtSecret');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const KEY = 'nkxenH4xtSifc6k34GdgyHFu2y+00CQE7X+BfdmBVTM=';

describe('remote control (RustDesk)', () => {
    describe('settings', () => {
        it('is off by default and links the setup page only with a valid server', () => {
            assert.equal(resolveSettings(fromEnv({})).enabled, false);
            assert.equal(resolveSettings({}).downloadUrl, 'https://rustdesk.com/');
            const server = { idServer: 'rd.example.com' };
            assert.equal(resolveSettings({ server }).downloadUrl, '/remote-control/setup');
            assert.equal(resolveSettings({ server: { idServer: '<bad>' } }).downloadUrl, 'https://rustdesk.com/');
            assert.equal(resolveSettings({ server, downloadUrl: '/files/rd.exe' }).downloadUrl, '/files/rd.exe');
            for (const downloadUrl of ['javascript:alert(1)', '//evil.example.com']) {
                assert.equal(resolveSettings({ downloadUrl }).downloadUrl, 'https://rustdesk.com/');
            }
        });

        it('drops invalid server values', () => {
            assert.equal(resolveSetupConfig({ idServer: 'bad host<script>' }), null);
            assert.deepEqual(
                resolveSetupConfig({
                    idServer: 'rd.example.com',
                    relayServer: '<x>',
                    apiServer: 'javascript:1',
                    key: 'x',
                }),
                { idServer: 'rd.example.com', relayServer: '', apiServer: '', key: '' }
            );
        });
    });

    describe('setup page', () => {
        it('contains the values to import in RustDesk, escaped, without leftovers of the template', () => {
            const minimal = renderSetupPage(resolveSetupConfig({ idServer: 'rd.example.com' }));
            const setup = resolveSetupConfig({
                idServer: 'rd.example.com:21116',
                relayServer: 'relay.example.com',
                key: KEY,
            });
            const full = renderSetupPage(setup, { appName: '<img src=x onerror=1>' });
            for (const html of [minimal, full]) assert.doesNotMatch(html, /\{\{|<!--(IF|ELSE|ENDIF)/);
            assert.ok(!full.includes('<img src=x'));
            assert.ok(full.includes('data-copy-text="relay.example.com"'));

            const { document } = new JSDOM(full).window;
            const imported = document.getElementById('import-config').value.split('').reverse().join('');
            assert.deepEqual(JSON.parse(Buffer.from(imported, 'base64').toString('utf8')), {
                host: 'rd.example.com:21116',
                relay: 'relay.example.com',
                api: '',
                key: KEY,
            });
            assert.equal(document.getElementById('import-config').value, buildImportString(setup));
        });

        it('only uses files that exist', () => {
            const { document } = new JSDOM(renderSetupPage(resolveSetupConfig({ idServer: 'rd.example.com' }))).window;
            const files = [...document.querySelectorAll('[src], link[href]')]
                .map((el) => el.getAttribute('src') || el.getAttribute('href'))
                .filter((url) => url.startsWith('/'));
            assert.ok(files.length >= 3);
            files.forEach((file) =>
                assert.ok(
                    fs.readdirSync(path.join(ROOT, 'public', path.dirname(file))).includes(path.basename(file)),
                    file
                )
            );
        });

        it('opens only with a token made for it', () => {
            const { remoteControl, createRoom } = getJwtKeys('a'.repeat(32));
            assert.equal(isSetupTokenValid(remoteControl, createSetupToken(remoteControl, 'room')), true);
            assert.equal(isSetupTokenValid(remoteControl, createSetupToken(createRoom, 'room')), false);
            assert.equal(isSetupTokenValid(remoteControl, jwt.sign({ scope: 'create-room' }, remoteControl)), false);
            const expired = jwt.sign({ scope: 'rc-setup' }, remoteControl, { expiresIn: -10 });
            for (const token of [undefined, '', 'abc', ['x'], expired]) {
                assert.equal(isSetupTokenValid(remoteControl, token), false);
            }
        });
    });

    describe('client', () => {
        let window;
        let me;
        let sent;
        let notices;
        let opened;
        let copied;
        let dialog;
        let channelOpen;
        let remoteControl;

        beforeEach(() => {
            ({ window } = new JSDOM(read('public/views/client.html'), { runScripts: 'outside-only' }));
            window.eval(`${read('public/js/roomTemplate.js')}\nwindow.renderRoomTemplate = renderRoomTemplate;`);
            window.eval(`${read('public/js/remoteControl.js')}\nwindow.RemoteControl = RemoteControl;`);
            me = { presenter: true, peers: { bob: 'Bob <b>' } };
            sent = [];
            notices = [];
            opened = [];
            copied = [];
            dialog = null;
            channelOpen = true;
            const popup = window.document.createElement('div');
            window.Swal = { getPopup: () => popup };
            remoteControl = new window.RemoteControl({
                fire: (options) => {
                    popup.innerHTML = options.html;
                    options.didOpen?.(popup);
                    return new Promise((resolve) => (dialog = { options, popup, resolve }));
                },
                render: window.renderRoomTemplate,
                sendRequest: (peer_id) => sent.push({ to: peer_id }),
                sendAnswer: (to, answer) => channelOpen && !!sent.push({ to, ...answer }),
                isPresenter: () => me.presenter,
                getPeerName: (peer_id) => me.peers[peer_id] || '',
                notify: (type, text) => notices.push(text),
                copy: async (text) => !!copied.push(text),
                open: (url) => opened.push(url),
            });
            remoteControl.configure({ enabled: true, download_url: '/remote-control/setup' });
        });

        afterEach(() => window.close());

        const answer = async (result) => {
            dialog.resolve(result);
            await sleep(0);
        };
        const ask = async () => {
            remoteControl.ask('bob');
            await answer({ isConfirmed: true });
        };

        it('asks only after the presenter confirms, and is still allowed to', async () => {
            remoteControl.ask('bob');
            assert.equal(dialog.popup.querySelector('strong').textContent, 'Bob <b>');
            await answer({ isConfirmed: false });
            assert.deepEqual(sent, []);

            remoteControl.ask('bob');
            me.presenter = false;
            await answer({ isConfirmed: true });
            assert.deepEqual(sent, []);

            me.presenter = true;
            await ask();
            assert.deepEqual(sent, [{ to: 'bob' }]);
        });

        it('does nothing for participants, or when the server disables it', () => {
            me.presenter = false;
            remoteControl.ask('bob');
            me.presenter = true;
            remoteControl.configure({ enabled: false });
            remoteControl.ask('bob');
            remoteControl.handleRequest({ peer_id: 'bob', peer_name: 'Bob' });
            assert.equal(dialog, null);
            assert.equal(remoteControl.canAsk(), false);
        });

        it('sends the credentials to who asked, once they are valid', async () => {
            remoteControl.handleRequest({ peer_id: 'boss', peer_name: 'Boss', setup_token: 'a.b' });
            const { popup, options } = dialog;
            assert.equal(popup.querySelector('a').getAttribute('href'), '/remote-control/setup?t=a.b');
            const type = (id, password) => {
                popup.querySelector('#remoteControlId').value = id;
                popup.querySelector('#remoteControlPassword').value = password;
                return options.preConfirm();
            };
            const errors = () =>
                ['Id', 'Password'].filter((name) => !popup.querySelector(`#remoteControl${name}Error`).hidden);
            assert.deepEqual(errors(), []);
            assert.equal(type('12', ''), false);
            assert.deepEqual(errors(), ['Id', 'Password']);
            popup.querySelector('#remoteControlId').dispatchEvent(new window.Event('input'));
            assert.deepEqual(errors(), ['Password'], 'typing clears the error of that field');
            assert.equal(type('123 456 789', '<img>'), false);
            assert.deepEqual(errors(), ['Password']);
            await answer({ isConfirmed: true, value: type('123 456 789', ' secret ') });
            assert.deepEqual(sent, [{ to: 'boss', accepted: true, id: '123456789', password: 'secret' }]);
        });

        it('shows and hides the password', () => {
            remoteControl.handleRequest({ peer_id: 'boss', peer_name: 'Boss' });
            const input = dialog.popup.querySelector('#remoteControlPassword');
            const toggle = dialog.popup.querySelector('#remoteControlPasswordToggle');
            toggle.click();
            assert.equal(input.type, 'text');
            assert.equal(toggle.getAttribute('aria-pressed'), 'true');
            toggle.click();
            assert.equal(input.type, 'password');
        });

        it('groups the numeric IDs as RustDesk does', () => {
            assert.equal(window.RemoteControl.formatId('987654321'), '987 654 321');
            assert.equal(window.RemoteControl.formatId('1234567890'), '1 234 567 890');
            assert.equal(window.RemoteControl.formatId('my-laptop'), 'my-laptop');
        });

        it('tells the presenter when it is declined, and the participant when the presenter is gone', async () => {
            remoteControl.handleRequest({ peer_id: 'boss', peer_name: 'Boss' });
            await answer({ isDenied: true });
            assert.deepEqual(sent, [{ to: 'boss', accepted: false }]);

            channelOpen = false;
            remoteControl.handleRequest({ peer_id: 'boss', peer_name: 'Boss' });
            await answer({ isConfirmed: true, value: { id: '123456789', password: 'secret' } });
            assert.match(notices.at(-1), /Unable to reach the presenter/);

            await ask();
            await remoteControl.handleAnswer('bob', { accepted: false });
            assert.equal(notices.at(-1), 'Bob <b> declined the remote control request');
        });

        it('opens RustDesk only for an answer it asked for, once', async () => {
            const credentials = { accepted: true, id: '123456789', password: 'p#1/?' };
            remoteControl.handleAnswer('bob', credentials);
            assert.equal(dialog, null, 'never asked');

            await ask();
            dialog = null;
            remoteControl.handleAnswer('eve', credentials);
            assert.equal(dialog, null, 'someone else');

            remoteControl.handleAnswer('bob', credentials);
            const codes = [...dialog.popup.querySelectorAll('code')].map((el) => el.textContent);
            assert.deepEqual(codes, ['123 456 789', 'p#1/?']);
            dialog.popup.querySelector('[data-copy="id"]').click();
            assert.deepEqual(copied, ['123456789'], 'copied without spaces');
            await answer({ isConfirmed: true });
            assert.deepEqual(opened, ['rustdesk://connection/new/123456789?password=p%231%2F%3F']);

            dialog = null;
            remoteControl.handleAnswer('bob', credentials);
            assert.equal(dialog, null, 'already answered');

            await ask();
            dialog = null;
            remoteControl.handleAnswer('bob', { ...credentials, id: '1/../../x' });
            assert.equal(dialog, null, 'not a RustDesk ID');
        });
    });

    describe('server', function () {
        this.timeout(40000);

        let server;
        let port;
        let peers = [];
        let room;
        let roomCount = 0;

        async function start(env) {
            server = spawn(process.execPath, [path.join(ROOT, 'app/src/server.js')], {
                env: {
                    ...process.env,
                    PORT: String(port),
                    JWT_KEY: 'test-jwt-key-0123456789-abcdefghijklmnop',
                    HOST_PROTECTED: 'false',
                    HOST_USER_AUTH: 'false',
                    LOBBY_ENABLED: 'false',
                    NGROK_ENABLED: 'false',
                    SENTRY_ENABLED: 'false',
                    IP_LOOKUP_ENABLED: 'false',
                    OIDC_ENABLED: 'false',
                    ...env,
                },
                stdio: 'ignore',
            });
            for (let i = 0; i < 100; i++) {
                try {
                    return await fetch(`http://localhost:${port}/`, { redirect: 'manual' });
                } catch {
                    await sleep(200);
                }
            }
            throw new Error('Server did not become ready in time');
        }

        function join(name) {
            return new Promise((resolve, reject) => {
                const socket = io(`http://localhost:${port}`, { transports: ['websocket'], forceNew: true });
                const peer = { socket, name, requests: [] };
                peers.push(peer);
                const timer = setTimeout(() => reject(new Error(`${name} did not join`)), 6000);
                socket.on('remoteControl', (data) => peer.requests.push(data));
                socket.on('serverInfo', (data) => {
                    clearTimeout(timer);
                    peer.info = data.remote_control;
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

        async function request(from, to, extra = {}) {
            from.socket.emit('remoteControl', {
                room_id: room,
                peer_id: to.socket.id,
                peer_name: from.name,
                peer_uuid: `uuid-${from.name}`,
                ...extra,
            });
            await sleep(200);
        }

        const status = async (query = '') =>
            (await fetch(`http://localhost:${port}/remote-control/setup${query}`)).status;

        beforeEach(() => (room = `remote-control-${++roomCount}`));

        afterEach(() => {
            peers.forEach((peer) => peer.socket.close());
            peers = [];
        });

        describe('enabled', () => {
            before(async () => {
                port = 3084;
                await start({
                    REMOTE_CONTROL_ENABLED: 'true',
                    REMOTE_CONTROL_DOWNLOAD_URL: '',
                    REMOTE_CONTROL_DOWNLOAD_URL_PUBLIC: 'false',
                    REMOTE_CONTROL_SERVER_HOST: 'rd.example.com',
                });
            });

            after(() => server?.kill('SIGKILL'));

            it('relays the request of a presenter, with a link to the setup page', async () => {
                const host = await join('host');
                const guest = await join('guest');
                const other = await join('other');
                assert.deepEqual(guest.info, { enabled: true, download_url: '/remote-control/setup' });

                await request(host, guest, { password: 'x', setup_token: 'fake' });
                assert.equal(guest.requests.length, 1);
                assert.equal(other.requests.length, 0);
                const { setup_token, ...data } = guest.requests[0];
                assert.deepEqual(data, { peer_id: host.socket.id, peer_name: 'host' });

                assert.equal(await status(), 404);
                assert.equal(await status('?t=fake'), 404);
                assert.equal(await status(`?t=${setup_token}`), 200);
            });

            it('refuses participants and limits repeated requests', async () => {
                const host = await join('host');
                const guest = await join('guest');
                await request(guest, host);
                await request(guest, host, { peer_name: 'host' });
                assert.deepEqual(host.requests, []);

                await request(host, guest);
                await request(host, guest);
                assert.equal(guest.requests.length, 1);
            });
        });

        describe('disabled', () => {
            before(async () => {
                port = 3083;
                await start({ REMOTE_CONTROL_ENABLED: 'false', REMOTE_CONTROL_SERVER_HOST: 'rd.example.com' });
            });

            after(() => server?.kill('SIGKILL'));

            it('ignores the requests and has no setup page', async () => {
                const host = await join('host');
                const guest = await join('guest');
                assert.equal(guest.info.enabled, false);
                await request(host, guest);
                assert.deepEqual(guest.requests, []);
                assert.equal(await status(), 404);
            });
        });
    });
});
