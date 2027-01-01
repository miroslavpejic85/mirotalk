'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const sinon = require('sinon');
const { JSDOM } = require('jsdom');

const read = (file) => fs.readFileSync(path.join(__dirname, '../', file), 'utf8');
const client = read('public/js/client.js');
const swalStyles = read('public/css/client.css');
const start = client.indexOf('function userLog(');
const end = client.indexOf('async function playSound(', start);
const swalScript = new vm.Script(read('public/js/swal.js'));
const clientScript = new vm.Script(client.slice(start, end));
const utilsScript = new vm.Script(read('public/js/utils.js'));

describe('SweetAlert notification UX', function () {
    // The first JSDOM/VM setup can exceed mocha's 2s default on loaded CI runners.
    this.timeout(10000);

    let dom;
    let clock;
    let context;
    let swal;
    let visible;
    let popup;
    let close;
    let sound;

    before(() => {
        new JSDOM('<!doctype html><body></body>').window.close();
    });

    beforeEach(() => {
        dom = new JSDOM('<!doctype html><body><button id="outside">Outside</button></body>');
        clock = sinon.useFakeTimers();
        visible = false;
        popup = dom.window.document.createElement('div');
        sound = sinon.spy();
        swal = {
            mixin: sinon.stub(),
            isVisible: () => visible,
            getPopup: () => popup,
            stopTimer: sinon.spy(),
            resumeTimer: sinon.spy(),
            fire: sinon.stub().callsFake((options) => {
                visible = true;
                popup.classList.toggle('swal2-toast', !!options.toast);
                return new Promise((resolve) => {
                    close = (result = { isDismissed: true }) => {
                        visible = false;
                        resolve(result);
                    };
                });
            }),
        };
        swal.mixin.returns(swal);
        context = vm.createContext({
            chatOnVideo: { update() {}, delete() {} },
            isPresenter: false,
            allPeers: {},
            CHAT_GPT_NAME: 'ChatGPT',
            window: { Swal: swal },
            Swal: swal,
            document: dom.window.document,
            setTimeout,
            swBg: '#161b22',
            waitingMessages: null,
            saveChatHistory() {},
            getChatMessageEntry: (msgEl) => context.chatMessages.find((m) => m.msgId === msgEl.dataset.msgId),
            playSound: sound,
            alert: sinon.spy(),
        });
        swalScript.runInContext(context);
        clientScript.runInContext(context);
        utilsScript.runInContext(context);
    });

    afterEach(() => {
        clock.restore();
        dom.window.close();
    });

    it('centers acknowledgement errors without an auto-dismiss timer', () => {
        context.userLog('error', 'Camera unavailable');
        const options = swal.fire.firstCall.args[0];
        assert.equal(options.position, 'center');
        assert.equal(options.icon, 'error');
        assert.equal(options.title, 'Error');
        assert.equal(options.text, 'Camera unavailable');
        assert.equal(options.timer, undefined);
        assert.equal(options.toast, undefined);
        sinon.assert.calledWithExactly(sound, 'alert');
    });

    for (const type of ['info', 'success', 'warning']) {
        it(`shows ${type} feedback unobtrusively with readable duration`, () => {
            context.userLog(type, 'Action feedback');
            const options = swal.fire.firstCall.args[0];
            assert.equal(options.toast, true);
            assert.equal(options.position, 'top-end');
            assert.equal(options.titleText, 'Action feedback');
            assert.equal(options.showConfirmButton, false);
            assert.equal(options.showCloseButton, true);
            assert.equal(options.timerProgressBar, true);
            assert.equal(options.timer, type === 'warning' ? 6000 : 4000);
        });
    }

    it('allows an explicit centered warning', () => {
        context.userLog('warning', 'Please acknowledge', 'center');
        const options = swal.fire.firstCall.args[0];
        assert.equal(options.title, 'Warning');
        assert.equal(options.position, 'center');
        assert.equal(options.toast, undefined);
    });

    it('honors position and fourth-argument duration for recoverable errors', () => {
        context.userLog('error', 'Whisper microphone error', 'top-end', 6000);
        const options = swal.fire.firstCall.args[0];
        assert.equal(options.toast, true);
        assert.equal(options.position, 'top-end');
        assert.equal(options.timer, 6000);
    });

    it('preserves numeric duration and rich HTML for legacy toast callers', () => {
        context.userLog('toast', '<b>Meeting status</b>', 5000);
        const options = swal.fire.firstCall.args[0];
        assert.equal(options.html, '<b>Meeting status</b>');
        assert.equal(options.timer, 5000);
    });

    it('honors top-center placement without treating the position as a timer', () => {
        context.userLog('toast', 'Room locked', 'top', 6000);
        const options = swal.fire.firstCall.args[0];
        assert.equal(options.position, 'top');
        assert.equal(options.timer, 6000);
    });

    it('keeps rich success content centered for careful reading', () => {
        context.userLog('success-html', '<p>Details</p>');
        const options = swal.fire.firstCall.args[0];
        assert.equal(options.position, 'center');
        assert.equal(options.title, 'Success');
        assert.equal(options.html, '<p>Details</p>');
        assert.equal(options.timer, undefined);
    });

    it('gives short clipboard feedback at least three seconds', () => {
        context.msgPopup('success', 'Message copied!', 'top-end', 1000);
        assert.equal(swal.fire.firstCall.args[0].timer, 3000);
    });

    it('dismisses immediate switch feedback after two seconds without a progress bar', () => {
        context.userLog('switch', 'Notify & sounds OFF');
        const options = swal.fire.firstCall.args[0];
        assert.equal(options.toast, true);
        assert.equal(options.position, 'top-end');
        assert.equal(options.html, 'Notify & sounds OFF');
        assert.equal(options.timer, 2000);
        assert.equal(options.timerProgressBar, false);
        assert.equal(options.showCloseButton, true);
    });

    it('preserves longer switch durations when requested', () => {
        context.userLog('switch', 'Setting changed', 5000);
        assert.equal(swal.fire.firstCall.args[0].timer, 5000);
        assert.equal(swal.fire.firstCall.args[0].timerProgressBar, false);
    });

    for (const enabled of [true, false]) {
        it(`uses the ${enabled ? 'success' : 'info'} icon for a switch that is ${enabled ? 'ON' : 'OFF'}`, () => {
            context.userLog('info', 'Previous toast');
            context.userLog('switch', 'Setting changed', undefined, undefined, enabled);
            const options = swal.fire.lastCall.args[0];
            assert.equal(swal.fire.callCount, 2);
            assert.equal(options.icon, enabled ? 'success' : 'info');
            assert.equal(options.timer, 2000);
            assert.equal(options.timerProgressBar, false);
        });
    }

    it('uses the explicit switch state rather than guessing from message wording', () => {
        context.userLog('switch', 'ON appears in this label', undefined, undefined, false);
        assert.equal(swal.fire.lastCall.args[0].icon, 'info');
        context.userLog('switch', 'Caption will be shown', undefined, undefined, true);
        assert.equal(swal.fire.lastCall.args[0].icon, 'success');
    });

    it('shows the latest microphone switch feedback immediately ahead of queued toasts', async () => {
        context.userLog('info', 'Meeting update');
        const queued = context.userLog('info', 'Queued update');
        context.userLog('switch', 'Push to talk ON');
        assert.equal(swal.fire.callCount, 2);
        assert.equal(swal.fire.lastCall.args[0].html, 'Push to talk ON');
        context.userLog('switch', 'Push to talk OFF');
        assert.equal(swal.fire.callCount, 3);
        assert.equal(swal.fire.lastCall.args[0].html, 'Push to talk OFF');
        close();
        await clock.tickAsync(250);
        assert.equal(swal.fire.lastCall.args[0].titleText, 'Queued update');
        close();
        await queued;
        await clock.tickAsync(250);
        assert.equal(clock.countTimers(), 0);
    });

    it('does not replace an active confirmation with microphone switch feedback', async () => {
        context.userLog('error', 'Please acknowledge');
        const feedback = context.userLog('switch', 'Push to talk ON');
        await clock.tickAsync(1000);
        assert.equal(swal.fire.callCount, 1);
        close();
        await clock.tickAsync(250);
        assert.equal(swal.fire.callCount, 2);
        assert.equal(swal.fire.lastCall.args[0].html, 'Push to talk ON');
        close();
        await feedback;
    });

    for (const label of [
        'Notify & sounds',
        'Share room on join',
        'Buttons always visible',
        'Chat opens pinned by default',
        'Push to talk',
        'Noise suppression enabled',
        'Noise suppression disabled',
        'Audio pitch bar',
        'Custom theme keep',
        'Keyboard shortcuts',
        'Auto-open chat ON',
        'Read incoming messages aloud OFF',
        'Auto-open captions ON',
        'Transcription will be sent to all participants',
        'Server-side Whisper transcription enabled',
    ]) {
        it(`uses immediate feedback for ${label}`, () => {
            const calls = client.match(/userLog\(\s*'switch',\s*(?:'[^']*'|`[^`]*`)/g) || [];
            assert.ok(
                calls.some((call) => call.includes(label)),
                `Missing switch feedback for ${label}`
            );
        });
    }

    it('reserves room for the close button beside multi-line toast messages', () => {
        assert.match(
            swalStyles,
            /\.swal2-popup\.swal2-toast \{[^}]*grid-template-columns:\s*auto minmax\(0, 1fr\) var\(--ds-touch-min, 44px\);/
        );
        assert.match(
            swalStyles,
            /\.swal2-popup\.swal2-toast \.swal2-title,\s*\.swal2-popup\.swal2-toast \.swal2-html-container \{[^}]*min-width:\s*0;[^}]*padding:\s*0 !important;[^}]*overflow-wrap:\s*anywhere;/s
        );
        assert.match(swalStyles, /\.swal2-popup\.swal2-toast \.swal2-close \{[^}]*position:\s*static !important;/);
    });

    it('preserves an explicitly persistent toast', () => {
        context.toastMessage('info', 'Status', '', 'top', 0);
        assert.equal(swal.fire.firstCall.args[0].timer, 0);
    });

    it('centers single-message toast text alongside its icon and close button', () => {
        assert.match(
            swalStyles,
            /\.swal2-popup\.swal2-toast \.swal2-title:empty ~ \.swal2-html-container,\s*\.swal2-popup\.swal2-toast:has\(\.swal2-html-container:empty\) \.swal2-title \{[^}]*grid-row:\s*1 \/ 99;[^}]*align-self:\s*center;/s
        );
    });

    it('makes the toast close button red on hover and removes its focus shadow', () => {
        assert.match(swalStyles, /\.swal2-popup\.swal2-toast \.swal2-close:hover \{[^}]*color:\s*#f27474;/);
        assert.match(
            swalStyles,
            /\.swal2-popup\.swal2-toast \.swal2-close:focus \{[^}]*box-shadow:\s*none !important;/
        );
    });

    it('retains titled rich toast content and longer warning defaults', () => {
        context.toastMessage('warning', 'Stop captions', '<b>Session notice</b>', 'top');
        const options = swal.fire.firstCall.args[0];
        assert.equal(options.title, 'Stop captions');
        assert.equal(options.html, '<b>Session notice</b>');
        assert.equal(options.position, 'top');
        assert.equal(options.timer, 6000);
    });

    it('queues feedback instead of replacing an active input or confirmation', async () => {
        visible = true;
        const first = context.userLog('toast', 'First update');
        const second = context.userLog('info', 'Second update');
        await clock.tickAsync(1000);
        sinon.assert.notCalled(swal.fire);
        visible = false;
        await clock.tickAsync(250);
        assert.equal(swal.fire.callCount, 1);
        assert.equal(swal.fire.firstCall.args[0].html, 'First update');
        close({ isDismissed: true });
        assert.equal((await first).isDismissed, true);
        await clock.tickAsync(250);
        assert.equal(swal.fire.callCount, 2);
        assert.equal(swal.fire.secondCall.args[0].titleText, 'Second update');
        close();
        await second;
        await clock.tickAsync(250);
        assert.equal(clock.countTimers(), 0);
    });

    it('queues Wake Lock errors behind an active pre-join dialog', async () => {
        visible = true;
        const feedback = context.userLog('error', 'Wake Lock permission denied', 'top-end');
        await clock.tickAsync(1000);
        sinon.assert.notCalled(swal.fire);

        visible = false;
        await clock.tickAsync(250);
        const options = swal.fire.firstCall.args[0];
        assert.equal(options.toast, true);
        assert.equal(options.position, 'top-end');
        assert.equal(options.titleText, 'Wake Lock permission denied');
        close();
        await feedback;
    });

    it('queues centered-by-default errors while the pre-join dialog is active', async () => {
        const initUser = dom.window.document.createElement('div');
        popup.appendChild(initUser);
        context.initUser = initUser;
        visible = true;

        const feedback = context.userLog('error', 'Microphone setup failed');
        await clock.tickAsync(500);
        sinon.assert.notCalled(swal.fire);

        visible = false;
        await clock.tickAsync(250);
        const options = swal.fire.firstCall.args[0];
        assert.equal(options.toast, true);
        assert.equal(options.position, 'top-end');
        assert.equal(options.titleText, 'Microphone setup failed');
        close();
        await feedback;
    });

    it('pauses on hover or focus and resumes after leaving', () => {
        context.msgPopup('info', 'Readable feedback');
        const popup = dom.window.document.createElement('div');
        popup.innerHTML = '<button>Dismiss</button>';
        dom.window.document.body.appendChild(popup);
        const didOpen = sinon.spy();
        close();
        context.showSwalToast({ titleText: 'Test', didOpen });
        swal.fire.lastCall.args[0].didOpen(popup);
        sinon.assert.calledWithExactly(didOpen, popup);
        popup.dispatchEvent(new dom.window.Event('mouseenter'));
        sinon.assert.calledOnce(swal.stopTimer);
        popup.dispatchEvent(new dom.window.Event('mouseleave'));
        sinon.assert.calledOnce(swal.resumeTimer);
        popup.querySelector('button').focus();
        assert.equal(swal.stopTimer.callCount, 2);
        popup.dispatchEvent(new dom.window.Event('mouseleave'));
        assert.equal(swal.resumeTimer.callCount, 1);
        dom.window.document.getElementById('outside').focus();
        assert.equal(swal.resumeTimer.callCount, 2);
    });

    it('uses a non-blocking success toast on entry pages and centered validation', () => {
        context.popup('success', 'Room link copied to clipboard');
        assert.equal(swal.fire.firstCall.args[0].toast, true);
        assert.equal(swal.fire.firstCall.args[0].position, 'top-end');
        close();
        context.popup('warning', 'Room name empty!');
        assert.equal(swal.fire.lastCall.args[0].position, 'center');
        assert.equal(swal.fire.lastCall.args[0].title, 'Warning');
        assert.equal(swal.fire.lastCall.args[0].text, 'Room name empty!');
    });

    for (const confirmed of [false, true]) {
        it(`${confirmed ? 'performs' : 'cancels'} message deletion only after the confirmation next to its button`, async () => {
            const remove = sinon.spy();
            const bin = {};
            context.ConfirmPopover = { ask: sinon.stub().resolves(confirmed) };
            context.getId = sinon.stub().returns({
                remove,
                isConnected: true,
                dataset: { chatType: 'private', chatPeer: 'ChatGPT' },
                querySelector: () => bin,
            });
            context.refreshMessageGrouping = sinon.spy();
            context.toggleMsgerEmptyNotice = sinon.spy();
            const functionStart = client.indexOf('function deleteMessage(');
            const functionEnd = client.indexOf('\nfunction copyToClipboard(', functionStart);
            vm.runInContext(client.slice(functionStart, functionEnd), context);
            context.deleteMessage('message-1');
            const [anchor, options] = context.ConfirmPopover.ask.firstCall.args;
            assert.equal(anchor, bin);
            assert.equal(options.text, 'Delete this message?');
            sinon.assert.notCalled(swal.fire);
            sinon.assert.notCalled(remove);
            await Promise.resolve();
            assert.equal(remove.callCount, confirmed ? 1 : 0);
            assert.equal(context.refreshMessageGrouping.callCount, confirmed ? 1 : 0);
        });
    }

    for (const fromId of ['me', 'peer-2']) {
        it(`${fromId === 'me' ? 'deletes own messages for everyone' : 'does not delete peer messages'}`, async () => {
            const remove = sinon.spy();
            context.ConfirmPopover = { ask: sinon.stub().resolves(true) };
            context.myPeerId = 'me';
            context.chatMessages = [{ msgId: 'm-1' }, { msgId: 'm-2' }];
            context.chatMessageRaw = new Map([['m-1', 'raw']]);
            context.getId = sinon.stub().returns({
                remove,
                isConnected: true,
                dataset: { msgId: 'm-1', fromId },
                querySelector: () => ({}),
            });
            context.sendToDataChannel = sinon.spy();
            context.refreshMessageGrouping = sinon.spy();
            context.toggleMsgerEmptyNotice = sinon.spy();
            const functionStart = client.indexOf('function deleteMessage(');
            const functionEnd = client.indexOf('\nfunction copyToClipboard(', functionStart);
            vm.runInContext(client.slice(functionStart, functionEnd), context);
            context.deleteMessage('message-1');
            const isOwn = fromId === 'me';
            const { ask } = context.ConfirmPopover;
            assert.equal(ask.callCount, isOwn ? 1 : 0);
            if (isOwn) {
                assert.equal(ask.firstCall.args[1].text, 'Delete this message for everyone?');
                await Promise.resolve();
            }
            assert.equal(remove.callCount, isOwn ? 1 : 0);
            assert.equal(context.sendToDataChannel.callCount, isOwn ? 1 : 0);
            if (isOwn) {
                assert.deepEqual(JSON.parse(JSON.stringify(context.sendToDataChannel.firstCall.args[0])), {
                    type: 'chatDelete',
                    msg_id: 'm-1',
                    fromId: 'me',
                });
                assert.deepEqual(
                    context.chatMessages.map((m) => m.msgId),
                    ['m-2']
                );
                assert.equal(context.chatMessageRaw.has('m-1'), false);
            }
        });
    }

    it('removes incoming deleted messages only when authored by the sending peer', () => {
        const doc = dom.window.document;
        const chat = doc.createElement('div');
        chat.innerHTML = `
            <div class="msg" data-msg-id="m-1" data-from-id="peer-1" data-chat-type="public"></div>
            <div class="msg" data-msg-id="m-2" data-from-id="peer-2" data-chat-type="public"></div>`;
        doc.body.appendChild(chat);
        context.msgerChat = chat;
        context.chatMessages = [{ msgId: 'm-1' }, { msgId: 'm-2' }];
        context.chatMessageRaw = new Map();
        context.unreadMessages = { public: 2, private: {} };
        context.isConversationCurrentlyVisible = () => false;
        context.refreshUnreadBadges = sinon.spy();
        context.refreshMessageGrouping = sinon.spy();
        context.toggleMsgerEmptyNotice = sinon.spy();
        const functionStart = client.indexOf('function removeChatMessageElement(');
        const functionEnd = client.indexOf('\nfunction copyToClipboard(', functionStart);
        vm.runInContext(client.slice(functionStart, functionEnd), context);

        context.handleDataChannelChatDelete({ type: 'chatDelete', msg_id: 'm-2' }, 'peer-1');
        assert.equal(chat.querySelectorAll('.msg').length, 2);

        context.handleDataChannelChatDelete({ type: 'chatDelete', msg_id: 'm-1' }, 'peer-1');
        assert.equal(chat.querySelector('[data-msg-id="m-1"]'), null);
        assert.ok(chat.querySelector('[data-msg-id="m-2"]'));
        assert.deepEqual(
            context.chatMessages.map((m) => m.msgId),
            ['m-2']
        );
        assert.equal(context.unreadMessages.public, 1);
        chat.remove();
    });

    const loadChatEdit = (chat) => {
        context.msgerChat = chat;
        context.myPeerId = 'me';
        context.roomModeration = null;
        context.getChatModerationRule = () => 'chat_cant_publicly';
        context.isPeerChatBlocked = () => false;
        context.chatMessageRaw = new Map();
        context.sendToDataChannel = sinon.spy();
        context.filterXSS = (s) => s;
        context.checkMsg = (s) => (s.trim() ? s : undefined);
        context.processMessage = (s) => `<p>${s}</p>`;
        context.hljs = { highlightAll: sinon.spy() };
        context.getFormatDate = () => '10:00';
        const functionStart = client.indexOf('function isOwnSharedChatMessage(');
        const functionEnd = client.indexOf('\nfunction copyToClipboard(', functionStart);
        vm.runInContext(client.slice(functionStart, functionEnd), context);
    };

    const chatEditMarkup = `
        <div class="msg" id="msg-1" data-msg-id="m-1" data-from-id="me">
            <div class="msg-info-time">09:00</div>
            <div class="msg-text"><span id="message-1">old</span></div>
        </div>
        <div class="msg" id="msg-2" data-msg-id="m-2" data-from-id="peer-1">
            <div class="msg-info-time">09:01</div>
            <div class="msg-text"><span id="message-2">peer</span></div>
        </div>`;

    it('edits own messages for everyone and marks them as edited', async () => {
        const doc = dom.window.document;
        const chat = doc.createElement('div');
        chat.innerHTML = chatEditMarkup;
        doc.body.appendChild(chat);
        loadChatEdit(chat);
        context.chatMessages = [{ msgId: 'm-1', msg: 'old' }];
        context.chatMessageRaw.set('m-1', 'old raw');
        context.getId = (id) => doc.getElementById(id);

        context.editMessage('msg-1');
        const options = swal.fire.firstCall.args[0];
        assert.equal(options.title, 'Edit message');
        assert.equal(options.input, 'textarea');
        assert.equal(options.inputValue, 'old raw');
        close({ isConfirmed: true, value: 'new text' });
        await Promise.resolve();
        await Promise.resolve();

        assert.deepEqual(JSON.parse(JSON.stringify(context.sendToDataChannel.firstCall.args[0])), {
            type: 'chatEdit',
            msg_id: 'm-1',
            fromId: 'me',
            msg: 'new text',
        });
        assert.equal(doc.getElementById('message-1').innerHTML, '<p>new text</p>');
        assert.equal(chat.querySelector('#msg-1 .msg-edited-badge').textContent, 'edited');
        assert.equal(context.chatMessageRaw.get('m-1'), 'new text');
        assert.equal(context.chatMessages[0].msg, 'new text');
        assert.ok(context.chatMessages[0].edited);
        chat.remove();
    });

    it('does not offer editing of peer messages', () => {
        const doc = dom.window.document;
        const chat = doc.createElement('div');
        chat.innerHTML = chatEditMarkup;
        doc.body.appendChild(chat);
        loadChatEdit(chat);
        context.getId = (id) => doc.getElementById(id);

        context.editMessage('msg-2');
        sinon.assert.notCalled(swal.fire);
        chat.remove();
    });

    it('applies incoming edits only when authored by the sending peer', () => {
        const doc = dom.window.document;
        const chat = doc.createElement('div');
        chat.innerHTML = chatEditMarkup;
        doc.body.appendChild(chat);
        loadChatEdit(chat);
        context.chatMessages = [];

        context.handleDataChannelChatEdit({ type: 'chatEdit', msg_id: 'm-2', msg: 'hijack' }, 'peer-9');
        assert.equal(doc.getElementById('message-2').innerHTML, 'peer');
        assert.equal(chat.querySelector('#msg-2 .msg-edited-badge'), null);

        context.handleDataChannelChatEdit({ type: 'chatEdit', msg_id: 'm-2', msg: '   ' }, 'peer-1');
        assert.equal(doc.getElementById('message-2').innerHTML, 'peer');

        context.handleDataChannelChatEdit({ type: 'chatEdit', msg_id: 'm-2', msg: 'fixed' }, 'peer-1');
        assert.equal(doc.getElementById('message-2').innerHTML, '<p>fixed</p>');
        assert.ok(chat.querySelector('#msg-2 .msg-edited-badge'));
        chat.remove();
    });

    for (const confirmed of [false, true]) {
        it(`${confirmed ? 'sends' : 'does not send'} an eject action after confirmation`, async () => {
            context.images = { leave: 'leave.svg' };
            context.getId = sinon.stub().returns({ innerText: 'Participant' });
            context.sendToServer = sinon.spy();
            context.roomId = 'room-1';
            context.myPeerUUID = 'presenter-1';
            context.myPeerName = 'Presenter';
            const functionStart = client.indexOf('function kickOut(');
            const functionEnd = client.indexOf('\nfunction handleCaptionActions(', functionStart);
            vm.runInContext(client.slice(functionStart, functionEnd), context);
            context.kickOut('peer-1');
            const options = swal.fire.firstCall.args[0];
            assert.equal(options.position, 'center');
            assert.equal(options.focusCancel, true);
            assert.equal(options.inputPlaceholder, 'Reason (optional)');
            assert.equal(options.confirmButtonText, 'Eject participant');
            close({ isConfirmed: confirmed, value: '  Meeting ended  ' });
            await Promise.resolve();
            assert.equal(context.sendToServer.callCount, confirmed ? 1 : 0);
            if (confirmed) {
                assert.equal(context.sendToServer.firstCall.args[0], 'kickOut');
                assert.equal(context.sendToServer.firstCall.args[1].peer_id, 'peer-1');
                assert.equal(context.sendToServer.firstCall.args[1].peer_kicked_reason, 'Meeting ended');
            }
        });
    }

    for (const name of ['cleanMessages', 'cleanCaptions', 'confirmCleanBoard', 'kickOut']) {
        it(`centers ${name} while preserving confirmation controls`, () => {
            const functionStart = client.indexOf(`function ${name}(`);
            const functionEnd = client.indexOf('\nfunction ', functionStart + 1);
            const source = client.slice(functionStart, functionEnd);
            assert.match(source, /position: 'center'/);
            assert.match(source, /showCancelButton: true/);
            assert.match(source, /if \(!?result.isConfirmed/);
        });
    }

    describe('light confirmations', () => {
        const load = (name) => {
            const from = client.search(new RegExp(`^(async )?function ${name}\\(`, 'm'));
            vm.runInContext(client.slice(from, client.indexOf('\n}\n', from) + 3), context);
        };
        const button = { inView: true };
        const hidden = { inView: false };

        beforeEach(() => {
            context.ConfirmPopover = {
                isVisible: (element) => !!element?.inView,
                ask: sinon.stub().resolves(true),
            };
            load('confirmInline');
        });

        it('asks next to the first button in view', async () => {
            const options = { text: 'Sure?' };
            assert.equal(await context.confirmInline([null, hidden, button], options), true);
            sinon.assert.calledOnceWithExactly(context.ConfirmPopover.ask, button, options);
            sinon.assert.notCalled(swal.fire);
        });

        for (const destructive of [true, false]) {
            it(`asks in a dialog when no button is in view, ${destructive ? 'red' : 'not red'}`, async () => {
                const answer = context.confirmInline(hidden, {
                    title: 'Sure?',
                    confirmButtonText: 'Yes',
                    destructive,
                    findAnchor: () => null,
                });
                sinon.assert.notCalled(context.ConfirmPopover.ask);
                const options = swal.fire.firstCall.args[0];
                assert.equal(options.title, 'Sure?');
                assert.equal(options.focusCancel, true);
                assert.equal(options.customClass?.confirmButton, destructive ? 'mirotalk-swal-destructive' : undefined);
                assert.ok(!('destructive' in options) && !('findAnchor' in options));
                close({ isConfirmed: false });
                assert.equal(await answer, false);
            });
        }

        for (const confirmed of [true, false]) {
            it(`${confirmed ? 'mutes' : 'does not mute'} a participant, or everyone, after the answer`, async () => {
                context.ConfirmPopover.ask.resolves(confirmed);
                Object.assign(context, {
                    thereArePeerConnections: () => true,
                    closeMsgerDropdownMenus: sinon.spy(),
                    closeAllMsgerParticipantDropdownMenus: sinon.spy(),
                    msgerSidebarDropDownMenuBtn: hidden,
                    msgerCPDropDownMenuBtn: button,
                    emitPeerAction: sinon.spy(),
                    emitPeersAction: sinon.spy(),
                    userLog: sinon.spy(),
                });
                load('disablePeer');
                load('disableAllPeers');
                await context.disablePeer('peer-1', 'audio', button);
                await context.disableAllPeers('video');
                assert.deepEqual(context.emitPeerAction.args, confirmed ? [['peer-1', 'muteAudio']] : []);
                assert.deepEqual(context.emitPeersAction.args, confirmed ? [['hideVideo']] : []);
                assert.deepEqual(
                    context.ConfirmPopover.ask.args.map(([anchor]) => anchor),
                    [button, button]
                );
            });
        }
    });

    for (const view of ['landing', 'newcall', 'login']) {
        it(`loads the shared renderer before utility alerts on ${view}`, () => {
            const html = read(`public/views/${view}.html`);
            const shared = html.indexOf('src="../js/swal.js"');
            assert.ok(shared > html.indexOf('sweetalert2@'));
            assert.ok(shared < html.indexOf('src="../js/utils.js"'));
        });
    }
});
