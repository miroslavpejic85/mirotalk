'use strict';

// npx mocha tests/test-geoLocation.js

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { JSDOM } = require('jsdom');
const { io } = require('socket.io-client');
const { resolveGeoLocationMode, getCountry, GeoLocationRequests } = require('../app/src/geoLocation');

const ROOT = path.join(__dirname, '..');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('geolocation', () => {
    describe('settings and country', () => {
        it('shares the precise position unless country is configured', () => {
            assert.equal(resolveGeoLocationMode(' Country '), 'country');
            assert.equal(resolveGeoLocationMode('contry'), 'precise');
            assert.equal(resolveGeoLocationMode(''), 'precise');
        });

        it('keeps only the country of the IP lookup, null when unknown', () => {
            assert.deepEqual(
                getCountry({
                    country_code: 'ES',
                    country: 'Spain',
                    city: 'Madrid',
                    latitude: '40.4',
                    longitude: '-3.7',
                }),
                { country_code: 'ES', country_name: 'Spain' }
            );
            assert.equal(getCountry(undefined), null);
            assert.equal(getCountry({ ip: '8.8.8.8' }), null);
        });

        it('answers the second request after the first popup was replaced', () => {
            const requests = new GeoLocationRequests();
            requests.add('room', 'alice', 'bob');
            requests.add('room', 'alice', 'bob');
            assert.equal(requests.take('room', 'alice', 'bob'), true);
            assert.equal(requests.take('room', 'alice', 'bob'), true);
            assert.equal(requests.take('room', 'alice', 'bob'), false);
        });
    });

    describe('client', () => {
        function setup(mode, isConfirmed = true) {
            const { window } = new JSDOM('', { runScripts: 'outside-only' });
            window.eval(
                fs.readFileSync(path.join(ROOT, 'public/js/geoLocation.js'), 'utf8') +
                    ';window.NotificationService = NotificationService; window.PeerGeoLocation = PeerGeoLocation;'
            );
            const popups = [];
            const sent = [];
            const toasts = [];
            let positionReads = 0;
            const geo = new window.PeerGeoLocation({
                room_id: 'room',
                peer_name: 'Bob',
                peer_id: 'bob',
                peer_uuid: 'uuid',
                sendToServer: (event, config) => sent.push(config),
                msgPopup: (icon, message) => toasts.push(message),
                notificationService: new window.NotificationService({
                    Swal: { fire: async (options) => (popups.push(options), { isConfirmed }) },
                    swBg: '',
                    images: {},
                    playSound: () => {},
                }),
                geoService: {
                    getCurrentPosition: (success) => {
                        positionReads++;
                        success({ coords: { latitude: 1, longitude: 2 } });
                    },
                },
                openURL: () => assert.fail('no map in country mode'),
                getMode: () => mode,
            });
            return { geo, popups, sent, toasts, positionReads: () => positionReads };
        }

        it('never reads the position in country mode', async () => {
            const { geo, popups, sent, positionReads } = setup('country');
            geo.confirmPeerGeoLocation({ peer_id: 'alice', peer_name: '<b>Alice</b>', request_id: 'r1' });
            await sleep(0);
            assert.equal(positionReads(), 0);
            assert.equal(sent[0].action, 'geoLocationOK');
            assert.equal(sent[0].data.geoLocation, null);
            assert.match(popups[0].html.textContent, /share your country with <b>Alice<\/b>\?/);
            assert.equal(popups[0].html.querySelector('b'), null);
        });

        it('still sends the position in precise mode', async () => {
            const { geo, sent } = setup('precise');
            geo.confirmPeerGeoLocation({ peer_id: 'alice', peer_name: 'Alice', request_id: 'r1' });
            await sleep(0);
            assert.deepEqual({ ...sent[0].data.geoLocation }, { latitude: 1, longitude: 2 });
        });

        it('shows the country, or that it is not available', () => {
            const { geo, popups, toasts } = setup('country');
            const show = (geoLocation) =>
                geo.handleGeoPeerLocation({ action: 'geoLocationOK', data: { peer_name: 'Bob', geoLocation } });
            show({ country_code: 'ES', country_name: 'Spain' });
            assert.match(popups[0].html.textContent, /^Bob: 🇪🇸 Spain/);
            show(null);
            assert.deepEqual(toasts, ['Bob: country not available']);
        });
    });

    describe('server in country mode', function () {
        this.timeout(40000);

        const PORT = 3127;
        const BASE = `http://localhost:${PORT}`;
        const ROOM = 'geo-room';
        const sockets = [];
        let serverProcess;
        let presenter;
        let guest;
        let other;

        async function join(peer_name) {
            const socket = io(BASE, { transports: ['websocket'], reconnection: false, forceNew: true });
            sockets.push(socket);
            socket.received = [];
            socket.on('cmd', (config) => socket.received.push(config));
            const identity = { peer_name, peer_uuid: `uuid-${peer_name}` };
            const serverInfo = new Promise((resolve, reject) => {
                socket.once('serverInfo', resolve);
                socket.once('connect_error', reject);
            });
            socket.emit('join', { channel: ROOM, channel_password: '', peer_info: {}, ...identity });
            socket.info = await serverInfo;
            socket.cmd = async (action, to, extra = {}) => {
                socket.emit('cmd', {
                    action,
                    send_to_all: false,
                    data: { room_id: ROOM, to_peer_id: to.id, ...identity, ...extra },
                });
                await sleep(300);
            };
            return socket;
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
                    GEO_LOCATION_MODE: 'country',
                },
                stdio: 'ignore',
            });
            for (let i = 0; ; i++) {
                try {
                    await fetch(BASE, { redirect: 'manual' });
                    break;
                } catch (error) {
                    if (i > 100) throw error;
                    await sleep(200);
                }
            }
            presenter = await join('presenter');
            guest = await join('guest');
            other = await join('other');
        });

        after(() => {
            sockets.forEach((socket) => socket.close());
            serverProcess?.kill('SIGKILL');
        });

        beforeEach(() => sockets.forEach((socket) => (socket.received.length = 0)));

        it('tells the mode to the clients', () => {
            assert.equal(guest.info.geo_location_mode, 'country');
        });

        it('never relays the position sent by a client', async () => {
            await presenter.cmd('geoLocation', guest);
            assert.equal(guest.received[0].action, 'geoLocation');

            await guest.cmd('geoLocationOK', presenter, { geoLocation: { latitude: 40.4, longitude: -3.7 } });
            assert.equal(presenter.received.length, 1);
            // Loopback address: country unknown
            assert.equal(presenter.received[0].data.geoLocation, null);
            assert.equal(presenter.received[0].data.peer_name, 'guest');
        });

        it('drops the requests of guests and the answers nobody asked for', async () => {
            await guest.cmd('geoLocation', other);
            await other.cmd('geoLocationOK', guest);
            await other.cmd('geoLocationOK', presenter);
            assert.deepEqual(
                [guest, other, presenter].map((socket) => socket.received.length),
                [0, 0, 0]
            );
        });
    });
});
