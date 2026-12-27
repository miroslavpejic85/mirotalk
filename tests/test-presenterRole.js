'use strict';

// npx mocha tests/test-presenterRole.js

require('should');

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');
const { spawn } = require('child_process');
const { io } = require('socket.io-client');

const SERVER = path.join(__dirname, '..', 'app', 'src', 'server.js');
const HOST = { username: 'host', password: 'host-password' };
const MEMBER = { username: 'member', password: 'member-password' };
const API_KEY_SECRET = 'presenter-role-test-secret';
const HANDOVER_DELAY_MS = 1000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function startServer(port, env = {}) {
    const child = spawn(process.execPath, [SERVER], {
        env: {
            ...process.env,
            PORT: String(port),
            JWT_KEY: 'test-jwt-key-0123456789-abcdefghijklmnop',
            PRESENTERS: '[]',
            PRESENTER_HANDOVER_ENABLED: 'true',
            PRESENTER_HANDOVER_DELAY: String(HANDOVER_DELAY_MS / 1000),
            HOST_PROTECTED: 'false',
            HOST_USER_AUTH: 'false',
            BREAKOUT_ROOMS_ENABLED: 'true',
            LOBBY_ENABLED: 'false',
            NGROK_ENABLED: 'false',
            SENTRY_ENABLED: 'false',
            IP_LOOKUP_ENABLED: 'false',
            OIDC_ENABLED: 'false',
            ...env,
        },
        stdio: 'ignore',
    });
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
        try {
            await fetch(`http://localhost:${port}/`, { redirect: 'manual' });
            return child;
        } catch {
            await sleep(200);
        }
    }
    child.kill('SIGKILL');
    throw new Error('Server did not become ready in time');
}

describe('presenter role', function () {
    this.timeout(40000);

    let port;
    let server;
    let room;
    let roomCount = 0;
    let peers = [];

    /** Join the current test room, resolves once the server accepted the peer */
    function join(name, extra = {}) {
        return new Promise((resolve, reject) => {
            const socket = io(`http://localhost:${port}`, {
                transports: ['websocket'],
                reconnection: false,
                forceNew: true,
            });
            const peer = { socket, name, uuid: extra.peer_uuid || `uuid-${name}`, events: [], roles: [] };
            peers.push(peer);
            const timer = setTimeout(() => reject(new Error(`${name} did not join`)), 6000);
            socket.onAny((event, data) => peer.events.push({ event, data }));
            socket.on('presenterRole', (data) => peer.roles.push(data));
            socket.on('unauthorized', () => reject(new Error(`${name} unauthorized`)));
            socket.on('serverInfo', (data) => {
                clearTimeout(timer);
                peer.isPresenter = data.is_presenter;
                resolve(peer);
            });
            socket.on('connect', () =>
                socket.emit('join', {
                    channel: room,
                    channel_password: '',
                    peer_uuid: peer.uuid,
                    peer_name: name,
                    peer_avatar: '',
                    peer_info: {},
                    ...extra,
                })
            );
        });
    }

    function send(peer, event, data) {
        peer.socket.emit(event, { room_id: room, peer_name: peer.name, peer_uuid: peer.uuid, ...data });
    }

    async function setRole(from, target, grant) {
        send(from, 'presenterRole', { peer_id: target.socket.id, grant });
        await sleep(200);
    }

    /** The server honors a presenter-only request of the peer */
    async function canModerate(peer) {
        const seen = peer.events.length;
        send(peer, 'moderation', { rule: 'audio_start_muted', status: true });
        await sleep(200);
        // An allowed change is echoed with its rule, a refused one only with the current rules
        return peer.events.slice(seen).some(({ event, data }) => event === 'moderation' && !!data.rule);
    }

    beforeEach(() => {
        room = `presenter-role-${port}-${++roomCount}`;
    });

    afterEach(() => {
        peers.forEach((peer) => peer.socket.close());
        peers = [];
    });

    describe('participant actions (client)', () => {
        const read = (file) => fs.readFileSync(path.join(__dirname, '..', 'public', file), 'utf8');
        const client = read('js/client.js');
        const extract = (name) => {
            const start = client.indexOf(`function ${name}(`);
            return client.slice(start, client.indexOf('\n}\n', start) + 3);
        };
        // The video menu items are displayed with !important
        const css = read('css/videoGrid.css').match(/^\.navbar-dropdown-item \{[^}]*\}/m)[0];

        let dom;

        function visibleActions({ isPresenter, peer }) {
            const { document } = dom.window;
            const context = vm.createContext({
                isPresenter,
                isBanEnabled: true,
                remoteControl: { canAsk: () => isPresenter },
                allPeers: { peer },
                aiAccess: null,
                activeConversation: { type: 'public', peerId: '' },
                buttons: {
                    chat: { showChatGPTBtn: true },
                    remote: {
                        showKickOutBtn: isPresenter,
                        showGeoLocationBtn: isPresenter,
                        showPresenterRoleBtn: true,
                    },
                },
                getId: (id) => document.getElementById(id),
            });
            vm.runInContext(
                ['setPresenterBadge', 'getPeerChatGPTAction', 'updatePeerPresenterActions'].map(extract).join('\n'),
                context
            );
            context.updatePeerPresenterActions('peer');
            return [...document.querySelectorAll('button')]
                .filter((btn) => dom.window.getComputedStyle(btn.parentElement).display !== 'none')
                .map((btn) => btn.id.replace('peer_', ''));
        }

        beforeEach(() => {
            const videoMenu = ['kickOut', 'remoteControl', 'makePresenter', 'removePresenter'];
            const list = ['pKickOut', 'pRemoteControl', 'pMakePresenter', 'pRemovePresenter', 'pSelectFile'];
            dom = new JSDOM(
                `<style>${css}</style><p id="peer_name"></p>` +
                    videoMenu
                        .map((id) => `<div class="navbar-dropdown-item"><button id="peer_${id}"></button></div>`)
                        .join('') +
                    `<ul>${list.map((id) => `<li><button id="peer_${id}"></button></li>`).join('')}</ul>`
            );
        });

        afterEach(() => dom.window.close());

        it('follow my role and the role of the participant', () => {
            const guest = { peer_presenter: false, peer_presenter_granted: false };
            const granted = { peer_presenter: true, peer_presenter_granted: true };
            const original = { peer_presenter: true, peer_presenter_granted: false };
            const kick = ['kickOut', 'remoteControl', 'pKickOut', 'pRemoteControl', 'pSelectFile'];

            visibleActions({ isPresenter: false, peer: granted }).should.eql(['pSelectFile']);
            visibleActions({ isPresenter: true, peer: original }).should.eql(kick);
            visibleActions({ isPresenter: true, peer: guest })
                .sort()
                .should.eql([...kick, 'makePresenter', 'pMakePresenter'].sort());
            visibleActions({ isPresenter: true, peer: granted })
                .sort()
                .should.eql([...kick, 'removePresenter', 'pRemovePresenter'].sort());
            dom.window.document.getElementById('peer_name').className.should.equal('isPresenter');
        });
    });

    describe('open rooms', () => {
        before(async () => {
            port = 3087;
            server = await startServer(port);
        });

        after(() => server?.kill('SIGKILL'));

        it('gives and takes back the role, enforced by the server and told to everyone', async () => {
            const host = await join('host');
            const guest = await join('guest');
            const other = await join('other');
            (await canModerate(guest)).should.be.false();

            await setRole(host, guest, true);
            for (const peer of [host, guest, other]) {
                peer.roles.should.have.length(1);
                peer.roles[0].should.containEql({
                    peer_id: guest.socket.id,
                    peer_name: 'guest',
                    is_presenter: true,
                    by: 'host',
                });
                JSON.stringify(peer.roles[0]).should.not.containEql('uuid');
            }
            (await canModerate(guest)).should.be.true();

            await setRole(host, guest, false);
            guest.roles[1].is_presenter.should.be.false();
            (await canModerate(guest)).should.be.false();
        });

        it('ignores participants, self changes and removing the original presenter', async () => {
            const host = await join('host');
            const guest = await join('guest');
            const other = await join('other');

            await setRole(guest, guest, true);
            await setRole(guest, other, true);
            send({ ...guest, name: host.name }, 'presenterRole', { peer_id: guest.socket.id, grant: true });
            await sleep(200);
            host.roles.should.be.empty();

            await setRole(host, guest, true);
            await setRole(guest, host, false);
            await setRole(guest, guest, false);
            host.roles.should.have.length(1);
            (await canModerate(host)).should.be.true();
        });

        it('keeps a given role after a reload, still removable, and drops it once taken back', async () => {
            const host = await join('host');
            let guest = await join('guest');
            await setRole(host, guest, true);

            guest.socket.close();
            await sleep(200);
            guest = await join('guest');
            guest.isPresenter.should.be.true();

            await setRole(host, guest, false);
            guest.roles.should.have.length(1);

            guest.socket.close();
            await sleep(200);
            guest = await join('guest');
            guest.isPresenter.should.be.false();
        });

        it('does not let an ejected participant come back as presenter', async () => {
            const host = await join('host');
            let guest = await join('guest');
            await setRole(host, guest, true);
            send(host, 'kickOut', { peer_id: guest.socket.id, peer_kicked_reason: '' });
            await sleep(200);
            guest.socket.close();
            await sleep(200);
            guest = await join('guest');
            guest.isPresenter.should.be.false();
        });

        it('hides the quiz answers again when the role is taken back', async () => {
            const host = await join('host');
            const guest = await join('guest');
            send(host, 'quiz', {
                action: 'create',
                title: 'Quiz',
                mode: 'step',
                anonymous: false,
                questions: [{ question: 'Q', options: ['a', 'b'], correct: 1 }],
            });
            await sleep(200);
            const lastList = () => guest.events.filter(({ event, data }) => event === 'quiz' && data.action === 'list');

            await setRole(host, guest, true);
            lastList().pop().data.quizzes[0].can_manage.should.be.true();
            await setRole(host, guest, false);
            const view = lastList().pop().data.quizzes[0];
            view.can_manage.should.be.false();
            view.questions.should.be.empty();
        });

        it('hands over to who joined first when the presenter leaves, who gets the role back on return', async () => {
            let host = await join('host');
            const first = await join('first');
            const second = await join('second');
            host.socket.close();
            await sleep(HANDOVER_DELAY_MS / 2);
            first.roles.should.be.empty();
            await sleep(HANDOVER_DELAY_MS);

            second.roles.should.have.length(1);
            second.roles[0].should.containEql({ peer_id: first.socket.id, is_presenter: true, by: '' });
            (await canModerate(first)).should.be.true();

            host = await join('host');
            host.isPresenter.should.be.true();
            await setRole(host, first, false);
            (await canModerate(first)).should.be.false();
        });

        it('does not hand over when the presenter is back in time or another one is in the room', async () => {
            let host = await join('host');
            const guest = await join('guest');
            const other = await join('other');
            host.socket.close();
            await sleep(HANDOVER_DELAY_MS / 2);
            host = await join('host');
            await sleep(HANDOVER_DELAY_MS * 1.5);
            guest.roles.should.be.empty();

            await setRole(host, other, true);
            host.socket.close();
            await sleep(HANDOVER_DELAY_MS * 1.5);
            guest.roles.should.have.length(1);
            guest.roles[0].peer_id.should.equal(other.socket.id);
        });

        it('carries a role changed during a breakout session in the ticket used after a reload', async () => {
            const host = await join('host');
            const guest = await join('guest');
            send(host, 'breakout', { action: 'open', rooms: ['A', 'B'], count: 2, assignments: {} });
            await sleep(300);
            await setRole(host, guest, true);
            await setRole(host, guest, false);
            const { data } = guest.events
                .filter(({ event, data }) => event === 'breakout' && data.action === 'ticket')
                .pop();

            guest.socket.close();
            await sleep(200);
            (await join('guest', { breakout_token: data.token })).isPresenter.should.be.false();
        });
    });

    describe('protected rooms', () => {
        const getToken = async (user, presenter) => {
            const res = await fetch(`http://localhost:${port}/api/v1/token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', authorization: API_KEY_SECRET },
                body: JSON.stringify({ ...user, presenter, expire: '1h' }),
            });
            return (await res.json()).token;
        };

        before(async () => {
            port = 3088;
            server = await startServer(port, {
                API_KEY_SECRET,
                API_DISABLED: '[]',
                HOST_PROTECTED: 'true',
                HOST_USERS: JSON.stringify([HOST, MEMBER]),
            });
        });

        after(() => server?.kill('SIGKILL'));

        it('never hands over to a guest, only to an authenticated participant', async () => {
            const host = await join('host', { peer_token: await getToken(HOST, true) });
            const guest = await join('guest');
            host.socket.close();
            await sleep(HANDOVER_DELAY_MS * 1.5);
            guest.roles.should.be.empty();

            const member = await join('member', { peer_token: await getToken(MEMBER, false) });
            member.isPresenter.should.be.false();
            await sleep(HANDOVER_DELAY_MS * 1.5);
            guest.roles.should.have.length(1);
            guest.roles[0].peer_id.should.equal(member.socket.id);
        });

        it('honors a presenter token of who joins second, whose role cannot be removed', async () => {
            const host = await join('host', { peer_token: await getToken(HOST, true) });
            const member = await join('member', { peer_token: await getToken(MEMBER, true) });
            member.isPresenter.should.be.true();
            (await canModerate(member)).should.be.true();
            await setRole(host, member, false);
            member.roles.should.be.empty();
        });

        it('keeps the role given to an authenticated participant after a reload', async () => {
            const host = await join('host', { peer_token: await getToken(HOST, true) });
            const peer_token = await getToken(MEMBER, false);
            let member = await join('member', { peer_token });
            await setRole(host, member, true);
            member.socket.close();
            await sleep(200);
            member = await join('member', { peer_token });
            member.isPresenter.should.be.true();
            (await canModerate(member)).should.be.true();
        });
    });
});
