'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const source = fs.readFileSync(path.join(__dirname, '../public/js/client.js'), 'utf8');
const extract = (name) => source.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n}`))[0];

describe('ending the room for everyone', () => {
    let context;
    let calls;
    let answer;

    beforeEach(() => {
        calls = [];
        context = vm.createContext({
            isPresenter: true,
            exitMenu: null,
            swBg: '',
            images: {},
            allPeers: { me: {}, a: {}, b: {} },
            myPeerId: 'me',
            myPeerUUID: 'uuid',
            myPeerName: 'Host',
            roomId: 'room',
            console,
            playSound() {},
            Swal: { fire: async () => ({ isConfirmed: answer }) },
            sendToServer: (event, { peer_id }) => calls.push(`${event}:${peer_id}`),
            leaveRoom: () => calls.push('ask to leave'),
            exitRoom: () => calls.push('exit'),
        });
        vm.runInContext(extract('handleExitLeaveForAll') + extract('leaveRoomForAll'), context);
    });

    const endRoom = async () => {
        context.handleExitLeaveForAll();
        await new Promise((resolve) => setImmediate(resolve));
    };

    it('removes nobody when the host cancels', async () => {
        answer = false;
        await endRoom();
        assert.deepEqual(calls, []);
    });

    it('removes the others and leaves without asking twice when confirmed', async () => {
        answer = true;
        await endRoom();
        assert.deepEqual(calls, ['kickOut:a', 'kickOut:b', 'exit']);
    });

    it('only leaves when the user is not a presenter', async () => {
        answer = true;
        context.isPresenter = false;
        await endRoom();
        assert.deepEqual(calls, ['ask to leave']);
    });
});
