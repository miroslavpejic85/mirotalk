'use strict';

// npx mocha test-api.js

require('should');

const sinon = require('sinon');
const proxyquire = require('proxyquire');
const jwt = require('jsonwebtoken');
const { decryptPayload } = require('../app/src/tokenPayload');
const ServerApi = require('../app/src/api');
const { getJwtKeys } = require('../app/src/jwtSecret');

describe('test-api', () => {
    let serverApi;
    const host = 'example.com';
    const authorization = 'secret-key';
    const apiKeySecret = 'secret-key';
    const timestamp = new Date().toISOString();

    beforeEach(() => {
        serverApi = new ServerApi(host, authorization, apiKeySecret);
    });

    afterEach(() => {
        sinon.restore();
    });

    describe('isAuthorized', () => {
        it('should return true when authorization matches the api key secret', () => {
            serverApi.isAuthorized().should.be.true();
        });

        it('should return false when authorization does not match the api key secret', () => {
            serverApi = new ServerApi(host, 'wrong-key', apiKeySecret);
            serverApi.isAuthorized().should.be.false();
        });

        it('should refuse the published default secrets, also when they match', () => {
            for (const secret of ['mirotalkp2p_default_secret', 'mirotalk_default_secret']) {
                serverApi = new ServerApi(host, secret, secret);
                serverApi.isAuthorized().should.be.false();
                serverApi.getUnauthorizedError().should.match(/API_KEY_SECRET/);
            }
        });

        it('should refuse every request when the secret is not set', () => {
            for (const unset of [undefined, '']) {
                new ServerApi(host, unset, unset).isAuthorized().should.be.false();
            }
        });
    });

    describe('getStats', () => {
        it('should return total number of rooms and users', () => {
            const roomList = {
                room1: {
                    peerId1: { peer_name: 'John Doe' },
                    peerId2: { peer_name: 'John Doe' },
                },
                room2: {
                    peerId1: { peer_name: 'John Doe' },
                },
            };

            const result = serverApi.getStats(roomList, timestamp);

            result.should.deepEqual({
                timestamp: timestamp,
                totalRooms: 2,
                totalPeers: 3,
            });
        });

        it('should return 0 users when there are no peers in any room', () => {
            const roomList = {
                room1: {},
                room2: {},
            };

            const result = serverApi.getStats(roomList, timestamp);

            result.should.deepEqual({
                timestamp: timestamp,
                totalRooms: 2,
                totalPeers: 0,
            });
        });

        it('should return 0 rooms when roomList is empty', () => {
            const roomList = {};

            const result = serverApi.getStats(roomList, timestamp);

            result.should.deepEqual({
                timestamp: timestamp,
                totalRooms: 0,
                totalPeers: 0,
            });
        });
    });

    describe('getMeetings', () => {
        it('should return formatted meetings with peer information', () => {
            const roomList = {
                room1: {
                    peerId1: {
                        peer_name: 'John Doe',
                        peer_presenter: true,
                        peer_video: true,
                        peer_audio: true,
                        peer_video_status: true,
                        peer_audio_status: true,
                        peer_screen_status: false,
                        peer_hand_status: false,
                        peer_rec_status: false,
                        peer_privacy_status: false,
                        os: 'macOS 10.15.7',
                        browser: 'Chrome 131.0.0.0',
                    },
                },
            };

            const result = serverApi.getMeetings(roomList);
            result.should.deepEqual(roomList);
        });

        it('should handle rooms with no peers', () => {
            const roomList = { room1: {} };
            const result = serverApi.getMeetings(roomList);
            result.should.deepEqual(roomList);
        });

        it('should never return the password of a locked room', () => {
            const roomList = { room1: { lock: true, password: 'secret', peer1: {} } };
            serverApi.getMeetings(roomList).should.deepEqual({ room1: { lock: true, peer1: {} } });
            roomList.room1.password.should.equal('secret');
        });
    });

    describe('meeting management', () => {
        const peers = {
            room1: { lock: true, password: 'secret', peer1: { peer_name: 'John', peer_audio_status: true } },
            breakout1: { peer2: { peer_name: 'Jane' } },
        };

        it('should return the participants without the room settings', () => {
            const { meeting } = serverApi.getMeeting(peers, 'room1');
            meeting.peers.should.have.length(1);
            meeting.peers[0].should.containEql({ id: 'peer1', name: 'John', audio: true, video: false });
            JSON.stringify(meeting).should.not.containEql('secret');
        });

        it('should report missing rooms, participants and invalid actions', () => {
            const kickPeer = sinon.stub();
            const sendAction = sinon.stub();

            for (const room of ['nope', '__proto__', 'constructor']) {
                serverApi.getMeeting(peers, room).status.should.equal(404);
                serverApi.endMeeting(peers, room, '', { kickPeer }).status.should.equal(404);
            }
            for (const id of ['nope', 'password']) {
                serverApi.removePeer(peers, 'room1', id, '', { kickPeer }).status.should.equal(404);
                serverApi.peerAction(peers, 'room1', id, 'mute', { sendAction }).status.should.equal(404);
            }
            for (const action of ['ejectAll', 'toString', undefined]) {
                serverApi.peerAction(peers, 'room1', 'peer1', action, { sendAction }).status.should.equal(400);
            }
            kickPeer.called.should.be.false();
            sendAction.called.should.be.false();
        });

        it('should end the meeting for everyone, breakout rooms included', () => {
            const kickPeer = sinon.stub();
            const rooms = ['room1', 'breakout1'];
            serverApi.endMeeting(peers, 'room1', ' Time\nis up ', { rooms, kickPeer }).success.should.be.true();
            kickPeer.args.should.deepEqual([
                ['room1', 'peer1', 'Time is up'],
                ['breakout1', 'peer2', 'Time is up'],
            ]);
        });

        it('should map actions to the notifications the clients handle', () => {
            const sendAction = sinon.stub();
            for (const action of ['mute', 'stopVideo', 'stopScreen']) {
                serverApi.peerAction(peers, 'room1', 'peer1', action, { sendAction }).success.should.be.true();
            }
            sendAction.args.map(([, action]) => action).should.deepEqual(['muteAudio', 'hideVideo', 'stopScreen']);
        });
    });

    describe('getActiveRooms', () => {
        const RoomBreakouts = require('../app/src/roomBreakouts');

        afterEach(() => RoomBreakouts.reset());

        it('returns the breakout room name given by the presenter', () => {
            const { session } = RoomBreakouts.create('main', { rooms: ['Living Room'] });
            const breakoutId = session.rooms[0].id;
            const peers = {
                main: { lock: false, s1: {} },
                [breakoutId]: { s2: {}, s3: {} },
            };

            const result = serverApi.getActiveRooms(peers);

            result.should.deepEqual([
                { id: 'main', peers: 1, join: `${serverApi.getProtocol()}${host}/join/main` },
                {
                    id: breakoutId,
                    name: 'Living Room',
                    peers: 2,
                    join: `${serverApi.getProtocol()}${host}/join/${breakoutId}`,
                },
            ]);
        });

        it('returns a join link that keeps the room name intact', () => {
            const rooms = ['Q&A', 'team #3', 'x?y', 'a/b', 'abc%'];
            const peers = Object.fromEntries(rooms.map((room) => [room, { s1: {} }]));

            const result = serverApi.getActiveRooms(peers);

            result.map((room) => room.id).should.deepEqual(rooms);
            result.forEach((room) => {
                const url = new URL(room.join);
                url.pathname.should.equal(`/join/${encodeURIComponent(room.id)}`);
                url.search.should.equal('');
                url.hash.should.equal('');
            });
        });

        it('still lists every room when a name cannot be URL-encoded', () => {
            const peers = { main: { s1: {} }, ['room\uD800#3']: { s2: {} } };

            const result = serverApi.getActiveRooms(peers);

            result.map((room) => room.id).should.deepEqual(['main', 'room\uD800#3']);
            result[0].join.should.equal(`${serverApi.getProtocol()}${host}/join/main`);
            const url = new URL(result[1].join);
            url.pathname.should.equal('/join/room%EF%BF%BD%233');
            url.hash.should.equal('');
        });
    });

    describe('getMeetingURL', () => {
        it('should return a meeting URL with a generated UUID', () => {
            const uuidV4Stub = sinon.stub().returns('12345');
            const ServerApi = proxyquire('../app/src/api', {
                uuid: { v4: uuidV4Stub },
            });

            serverApi = new ServerApi(host, authorization);

            const result = serverApi.getMeetingURL();
            result.should.equal('https://example.com/join/12345');
        });
    });

    describe('getJoinURL', () => {
        it('should return a valid join URL with the given data', () => {
            const data = {
                room: 'room1',
                name: 'John Doe',
                avatar: 'avatar.jpg',
                audio: true,
                video: false,
                screen: false,
                chat: false,
                hide: false,
                notify: false,
                duration: '00:30:00',
                token: { username: 'user', password: 'pass', presenter: true, expire: '1h' },
            };

            const tokenStub = sinon.stub(serverApi, 'getToken').returns('testToken');

            const result = serverApi.getJoinURL(data);
            result.should.equal(
                'https://example.com/join?room=room1&name=John%20Doe&avatar=avatar.jpg&audio=true&video=false&screen=false&chat=false&hide=false&notify=false&duration=00:30:00&token=testToken'
            );

            tokenStub.restore();
        });

        it('should use default values when data is not provided', () => {
            const randomStub = sinon.stub().returns('123456');
            const uuidV4Stub = sinon.stub().returns('room1');
            const ServerApi = proxyquire('../app/src/api', {
                uuid: { v4: uuidV4Stub },
            });

            serverApi = new ServerApi(host, authorization);
            sinon.stub(serverApi, 'getRandomNumber').callsFake(randomStub);

            const result = serverApi.getJoinURL({});
            result.should.equal(
                'https://example.com/join?room=room1&name=User-123456&avatar=false&audio=false&video=false&screen=false&chat=false&hide=false&notify=false&duration=unlimited'
            );
        });

        it('should add noiseSuppression only when provided', () => {
            const ServerApi = proxyquire('../app/src/api', {
                uuid: { v4: sinon.stub().returns('room1') },
            });
            serverApi = new ServerApi(host, authorization);

            serverApi
                .getJoinURL({ room: 'room1', noiseSuppression: false })
                .should.containEql('&noiseSuppression=false');
            serverApi.getJoinURL({ room: 'room1', noiseSuppression: '1' }).should.containEql('&noiseSuppression=1');
            serverApi.getJoinURL({ room: 'room1' }).should.not.containEql('noiseSuppression');
        });

        it('should encode the room name so the join URL keeps it and the other params', () => {
            sinon.stub(serverApi, 'getToken').returns('testToken');

            for (const room of ['Q&A', 'team #3', 'a+b', 'abc%']) {
                const params = new URL(serverApi.getJoinURL({ room, name: 'Bob', audio: true, token: {} }))
                    .searchParams;
                params.get('room').should.equal(room);
                params.get('name').should.equal('Bob');
                params.get('audio').should.equal('true');
                params.get('token').should.equal('testToken');
            }
        });
    });

    describe('getToken', () => {
        it('should return an encrypted JWT token', () => {
            const jwtSecret = 'test-jwt-secret-0123456789-abcdefghijkl';
            const jwtKeys = getJwtKeys(jwtSecret);
            const ServerApi = proxyquire('../app/src/api', {
                './config': { jwt: { key: jwtSecret, exp: '1h' }, '@noCallThru': true },
            });
            const serverApi = new ServerApi(host, authorization, apiKeySecret);
            const tokenData = { username: 'user', password: 'pass', presenter: true, expire: '1h' };
            const signStub = sinon.stub(jwt, 'sign').returns('jwtToken');

            const result = serverApi.getToken(tokenData);
            result.should.equal('jwtToken');

            signStub.calledOnce.should.be.true();
            const [claims, key, options] = signStub.firstCall.args;
            key.should.equal(jwtKeys.sign);
            options.should.eql({ expiresIn: '1h' });
            decryptPayload(claims.data, jwtKeys.encrypt).should.equal(
                JSON.stringify({ username: 'user', password: 'pass', presenter: 'true' })
            );

            signStub.restore();
        });

        it('should return an empty string if no token data is provided', () => {
            const result = serverApi.getToken(null);
            result.should.equal('');
        });
    });

    describe('getRandomNumber', () => {
        it('should return a random number between 0 and 999999', () => {
            const result = serverApi.getRandomNumber();
            result.should.be.within(0, 999999);
        });
    });
});
