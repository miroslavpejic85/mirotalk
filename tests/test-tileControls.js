'use strict';

// npx mocha tests/test-tileControls.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const sinon = require('sinon');
const { JSDOM } = require('jsdom');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const client = read('public/js/client.js');
const start = client.indexOf('function initTileControls(');
const source = client.slice(start, client.indexOf('\n}\n', start) + 3);

describe('camera tile controls without a mouse', () => {
    let window;
    let document;
    let clock;
    const shown = () => [...document.querySelectorAll('[data-controls-shown]')].map((el) => el.id);
    const tap = (id) => document.getElementById(id).click();

    beforeEach(() => {
        ({ window } = new JSDOM(
            `<!doctype html><html><body>
                <div id="grid">
                    <div id="myVideoWrap"><div class="navbar tile-center-bar"><button id="more"></button></div><video id="me"></video></div>
                    <div id="ann_videoWrap"><video id="ann"></video></div>
                </div>
                <div id="pinned"></div>
            </body></html>`,
            { runScripts: 'outside-only' }
        ));
        ({ document } = window);
        clock = sinon.useFakeTimers();
        Object.assign(window, { setTimeout, clearTimeout, matchMedia: () => ({ matches: false }) });
        window.eval(`${read('public/js/tileControls.js')}
            const videoMediaContainer = document.getElementById('grid');
            const videoPinMediaContainer = document.getElementById('pinned');
            ${source}
            initTileControls();`);
    });

    afterEach(() => {
        clock.restore();
        window.close();
    });

    it('shows them on the tapped tile only, and hides them with a second tap', () => {
        tap('me');
        assert.deepEqual(shown(), ['myVideoWrap']);
        tap('ann');
        assert.deepEqual(shown(), ['ann_videoWrap']);
        tap('ann');
        assert.deepEqual(shown(), []);
    });

    it('keeps them while they are used, and hides them after a while', () => {
        tap('me');
        tap('more');
        assert.deepEqual(shown(), ['myVideoWrap']);
        document.body.dispatchEvent(
            Object.assign(new window.Event('pointerdown', { bubbles: true }), { pointerType: 'touch' })
        );
        clock.tick(4000);
        assert.deepEqual(shown(), []);
    });
});
