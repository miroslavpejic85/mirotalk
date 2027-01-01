'use strict';

// npx mocha tests/test-confirmPopover.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const source = fs.readFileSync(path.join(__dirname, '../public/js/confirmPopover.js'), 'utf8');

describe('test-confirmPopover', () => {
    const OPTIONS = { text: 'Delete it?', confirmButtonText: 'Delete', cancelButtonText: 'Cancel' };
    const CHAT = { top: 100, bottom: 500, left: 600, right: 1000 };
    let window, document, ask, frames, rects;

    const popover = () => document.querySelector('.confirm-popover');
    const click = (selector) => document.querySelector(selector).click();
    const press = (key) =>
        document.activeElement.dispatchEvent(
            new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
        );
    const pointerDown = (el) => el.dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
    const nextFrame = () => frames.splice(0).forEach((callback) => callback());
    const rect = ({ top, bottom, left, right }) => ({
        ...{ top, bottom, left, right },
        width: right - left,
        height: bottom - top,
    });
    const moveBin = (id, top, left) => (rects[id] = { top, bottom: top + 30, left, right: left + 30 });

    beforeEach(() => {
        ({ window } = new JSDOM(
            `<div id="chat" style="overflow-y: auto"><button id="bin-1"></button><button id="bin-2"></button></div>
            <button id="other"></button>`,
            { runScripts: 'outside-only' }
        ));
        ({ document } = window);
        frames = [];
        rects = { chat: CHAT };
        moveBin('bin-1', 300, 780);
        moveBin('bin-2', 400, 780);
        window.requestAnimationFrame = (callback) => frames.push(callback);
        window.cancelAnimationFrame = () => (frames = []);
        window.innerWidth = 1024;
        window.innerHeight = 768;
        window.HTMLElement.prototype.getBoundingClientRect = function () {
            return rect(rects[this.id]);
        };
        Object.defineProperty(window.HTMLElement.prototype, 'offsetWidth', { get: () => 200 });
        Object.defineProperty(window.HTMLElement.prototype, 'offsetHeight', { get: () => 90 });
        window.eval(`${source}; window.ConfirmPopover = ConfirmPopover;`);
        ask = (id, options) => window.ConfirmPopover.ask(document.getElementById(id), { ...OPTIONS, ...options });
    });

    afterEach(() => window.close());

    it('confirms only with its button, and starts on Cancel', async () => {
        const confirmed = ask('bin-1');
        assert.equal(document.activeElement.textContent, 'Cancel');
        click('.confirm-popover-destructive');
        assert.equal(await confirmed, true);
        assert.equal(popover(), null);

        const cancelled = ask('bin-1');
        click('.confirm-popover-btn');
        assert.equal(await cancelled, false);
        assert.equal(document.activeElement.id, 'bin-1');
    });

    it('cancels with Esc, without closing the chat too', async () => {
        let reachedPage = false;
        document.addEventListener('keydown', () => (reachedPage = true));
        const answer = ask('bin-1');
        press('Escape');
        assert.equal(await answer, false);
        assert.equal(reachedPage, false);
    });

    it('cancels with a press elsewhere, but not on itself', async () => {
        const answer = ask('bin-1');
        pointerDown(popover());
        assert.ok(popover());
        pointerDown(document.getElementById('other'));
        assert.equal(await answer, false);
        assert.equal(popover(), null);
    });

    it('cancels with a second click on the same button, and moves to another one', async () => {
        const first = ask('bin-1');
        const second = ask('bin-2');
        assert.equal(await first, false);
        assert.equal(document.querySelectorAll('.confirm-popover').length, 1);
        assert.equal(await ask('bin-2'), false);
        assert.equal(await second, false);
        assert.equal(popover(), null);
    });

    it('opens below the button, or above when the window has no room, never over it', () => {
        ask('bin-1');
        assert.equal(popover().style.top, '340px');
        window.innerHeight = 420;
        moveBin('bin-1', 310, 780);
        nextFrame();
        assert.equal(popover().style.top, '210px');
    });

    it('stays inside the chat', () => {
        moveBin('bin-1', 300, 610);
        moveBin('bin-2', 300, 960);
        ask('bin-1');
        assert.equal(popover().style.left, '608px');
        ask('bin-2');
        assert.equal(popover().style.left, '792px');
    });

    it('follows the button while the chat scrolls, and cancels when it is out of view', async () => {
        const answer = ask('bin-1');
        moveBin('bin-1', 250, 780);
        nextFrame();
        assert.equal(popover().style.top, '290px');
        moveBin('bin-1', 40, 780);
        nextFrame();
        assert.equal(await answer, false);
        assert.equal(popover(), null);
    });

    it('cancels when the message is removed by someone else', async () => {
        const answer = ask('bin-1');
        document.getElementById('bin-1').remove();
        nextFrame();
        assert.equal(await answer, false);
        assert.equal(popover(), null);
    });

    it('shows a title over the text, and a button that is not red for light actions', () => {
        ask('bin-1', { title: 'Mute?', text: 'They can unmute', destructive: false });
        const label = (attribute) => document.getElementById(popover().getAttribute(attribute)).textContent;
        assert.equal(label('aria-labelledby'), 'Mute?');
        assert.equal(label('aria-describedby'), 'They can unmute');
        assert.ok(document.querySelector('.confirm-popover-primary'));
        assert.equal(document.querySelector('.confirm-popover-destructive'), null);
    });

    it('moves to the new button when its list is rendered anew', async () => {
        const bin = () => document.getElementById('bin-1');
        const answer = ask('bin-1', { findAnchor: bin });
        assert.ok(bin().hasAttribute('data-confirming'));
        bin().replaceWith(bin().cloneNode());
        bin().removeAttribute('data-confirming');
        moveBin('bin-1', 250, 780);
        nextFrame();
        assert.equal(popover().style.top, '290px');
        assert.ok(bin().hasAttribute('data-confirming'));
        click('.confirm-popover-destructive');
        assert.equal(await answer, true);
        assert.equal(bin().hasAttribute('data-confirming'), false);
    });

    it('knows when a button is not in view', () => {
        const { isVisible } = window.ConfirmPopover;
        const bin = document.getElementById('bin-1');
        assert.equal(isVisible(bin), true);
        moveBin('bin-1', 40, 780);
        assert.equal(isVisible(bin), false);
        bin.remove();
        assert.equal(isVisible(bin), false);
        assert.equal(isVisible(null), false);
    });
});
