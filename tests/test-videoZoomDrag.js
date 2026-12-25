'use strict';

// npx mocha tests/test-videoZoomDrag.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const clientSource = fs.readFileSync(path.join(root, 'public/js/client.js'), 'utf8');
const gridSource = fs.readFileSync(path.join(root, 'public/js/videoGrid.js'), 'utf8');

function extractFunction(src, name) {
    const match = src.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n\\}\\n`));
    assert.ok(match, `${name} not found`);
    return match[0];
}

// A 400x200 video at the top left of the page
function setup() {
    const { window } = new JSDOM('<div id="wrap"><video id="video"></video></div>', { runScripts: 'outside-only' });
    const video = window.document.getElementById('video');
    Object.defineProperty(video, 'offsetWidth', { value: 400 });
    Object.defineProperty(video, 'offsetHeight', { value: 200 });
    video.setPointerCapture = () => {};
    window.eval(`
        const ZOOM_CENTER_MODE = false;
        const isMobileDevice = false;
        const className = { videoOff: 'off' };
        const buttons = { local: { showZoomInOutBtn: false } };
        const myVideo = {};
        const isScreenStreaming = false;
        const getId = (id) => document.getElementById(id);
        const getSlALL = (selector) => document.querySelectorAll(selector);
        ${extractFunction(clientSource, 'handleVideoZoomInOut')}
        ${extractFunction(clientSource, 'handleVideoDrag')}
        ${extractFunction(gridSource, 'resetZoom')}
        window.resetZoom = resetZoom;
        handleVideoZoomInOut('status', 'wrap', 'in', 'out', 'video');
    `);

    let clicks = 0;
    video.addEventListener('click', () => clicks++);

    const fire = (type, x, y, init = {}) => {
        const event = new window.MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true });
        video.dispatchEvent(Object.assign(event, { pointerType: 'mouse', pointerId: 1, ...init }));
    };
    const wheel = (x, y, deltaY, times = 1) => {
        for (let i = 0; i < times; i++) fire('wheel', x, y, { deltaX: 0, deltaY });
    };
    const drag = (from, to) => {
        fire('pointerdown', ...from);
        fire('pointermove', ...to);
        fire('lostpointercapture', ...to);
        fire('click', ...to);
    };
    const scale = () => Number(video.style.scale || 1);
    // Offset in px of the center of the video
    const offset = () => {
        const [x = 0, y = 0] = (video.style.translate || '').split(' ').map(parseFloat);
        return [(x || 0) * 4, (y || 0) * 2];
    };
    return { window, video, wheel, drag, scale, offset, clicks: () => clicks };
}

function assertClose(actual, expected) {
    actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 0.01, `${actual} != ${expected}`));
}

describe('drag a video zoomed with the mouse wheel', () => {
    it('moves with the mouse, without the click that opens the full screen', () => {
        const { wheel, drag, offset, clicks } = setup();
        wheel(200, 100, -100, 8);
        drag([200, 100], [240, 80]);
        assertClose(offset(), [40, -20]);
        assert.equal(clicks(), 0);

        drag([200, 100], [201, 100]);
        assertClose(offset(), [40, -20]);
        assert.equal(clicks(), 1);
    });

    it('does not move when not zoomed, or with the native controls', () => {
        const { video, wheel, drag, offset, clicks } = setup();
        drag([200, 100], [240, 80]);
        assertClose(offset(), [0, 0]);
        assert.equal(clicks(), 1);

        wheel(200, 100, -100, 8);
        video.controls = true;
        drag([200, 100], [240, 80]);
        assertClose(offset(), [0, 0]);
    });

    it('stops at the borders of the video', () => {
        const { wheel, drag, offset, scale } = setup();
        wheel(200, 100, -100, 8);
        drag([200, 100], [5000, -5000]);
        assertClose(offset(), [((scale() - 1) * 400) / 2, (-(scale() - 1) * 200) / 2]);
    });

    it('keeps the dragged position on the next wheel', () => {
        const { wheel, drag, offset } = setup();
        wheel(200, 100, -100, 8);
        drag([200, 100], [240, 80]);
        wheel(200, 100, -100);
        assertClose(offset(), [44, -22]);
    });

    it('starts again from 1x after the grid resets the zoom', () => {
        const { window, wheel, drag, scale, offset } = setup();
        wheel(200, 100, -100, 8);
        window.resetZoom();
        drag([200, 100], [240, 80]);
        assertClose(offset(), [0, 0]);
        wheel(200, 100, -100);
        assertClose([scale()], [1.1]);
    });
});
