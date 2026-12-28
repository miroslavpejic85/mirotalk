'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const client = fs.readFileSync(path.join(__dirname, '../public/js/client.js'), 'utf8');
const sizeSource = client.slice(
    client.indexOf('const BUTTONS_BAR_SIZES'),
    client.indexOf('/**\n * Show the camera/microphone hint on the loading card')
);

describe('buttons bar size', () => {
    const BUTTONS = 9;
    const BUTTON_SIZE = { full: 50, small: 42, compact: 38 };
    // Everything but the main buttons: chevrons, gaps, padding
    const EXTRAS = { full: 273, small: 152, compact: 129 };
    let dom;
    let groupUpdates;

    function fit({ width, height = 800, left = '50%', position = 'horizontal' }) {
        dom = new JSDOM(`<div id="bottomButtons">${'<button></button>'.repeat(BUTTONS)}</div>`, {
            runScripts: 'outside-only',
        });
        const { window } = dom;
        const bar = window.document.getElementById('bottomButtons');
        bar.dataset.position = position;
        window.bottomButtons = bar;
        window.innerWidth = width;
        window.innerHeight = height;
        window.document.documentElement.style.setProperty('--bottom-btns-left', left);
        groupUpdates = 0;
        window.updateSettingsExtraGroups = () => groupUpdates++;

        const isVertical = position === 'vertical';
        const prop = isVertical ? '--toolbar-btn-height' : '--toolbar-btn-width';
        const size = () => bar.dataset.size || 'full';
        const button = () => parseFloat(bar.style.getPropertyValue(prop)) || BUTTON_SIZE[size()];
        const length = () => BUTTONS * button() + EXTRAS[size()];
        Object.defineProperty(bar, 'offsetWidth', { get: () => (isVertical ? 105 : length()) });
        Object.defineProperty(bar, 'offsetHeight', { get: () => (isVertical ? length() : 70) });
        bar.querySelectorAll('button').forEach((btn) => Object.defineProperty(btn, 'offsetWidth', { get: button }));
        window.getComputedStyle = (el) => ({
            getPropertyValue: (name) => el.style.getPropertyValue(name) || `${BUTTON_SIZE[size()]}px`,
        });
        window.eval(`${sizeSource}\nsyncButtonsBarSize();`);
        return { size: size(), length: length(), wraps: bar.hasAttribute('data-wrap') };
    }

    afterEach(() => dom.window.close());

    it('keeps the full size when there is room', () => {
        assert.deepEqual(fit({ width: 1280 }), { size: 'full', length: 723, wraps: false });
    });

    it('fits windows between the phone and the full size without hiding buttons', () => {
        for (const width of [830, 600, 560, 525]) {
            const { size, length, wraps } = fit({ width });
            assert.equal(size, 'small', `${width}px`);
            assert.ok(length <= width - 16, `${width}px: bar is ${length}px`);
            assert.equal(wraps, false);
            assert.equal(groupUpdates, 0);
        }
    });

    it('moves the secondary buttons into the menu on narrow windows, on one row', () => {
        for (const width of [501, 440, 390]) {
            const { size, length, wraps } = fit({ width });
            assert.equal(size, 'compact', `${width}px`);
            assert.ok(length <= width - 16, `${width}px: bar is ${length}px`);
            assert.equal(wraps, false);
            assert.equal(groupUpdates, 1);
        }
    });

    it('wraps only when the smallest buttons do not fit', () => {
        assert.equal(fit({ width: 320 }).wraps, true);
    });

    it('fits the space left by a pinned side panel', () => {
        const { size, length } = fit({ width: 900, left: '37.5%' });
        assert.equal(size, 'small');
        assert.ok(length <= 675 - 16);
    });

    it('fits a vertical bar in the window height', () => {
        const { size, length } = fit({ width: 1280, height: 560, position: 'vertical' });
        assert.equal(size, 'small');
        assert.ok(length <= 560 - 16);
    });
});
