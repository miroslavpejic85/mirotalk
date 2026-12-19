'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const roomSource = fs.readFileSync(path.join(__dirname, '..', 'public/js/client.js'), 'utf8');

function extract(name) {
    const start = roomSource.indexOf(`function ${name}(`);
    assert.ok(start > -1, `${name} must exist in client.js`);
    return roomSource.slice(start, roomSource.indexOf('\n}\n', start) + 2);
}

class Point {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }
}

function makeObject(width, height, center = null) {
    return {
        width,
        height,
        scaleX: 1,
        center,
        scale(value) {
            this.scaleX = value;
        },
        getScaledWidth() {
            return this.width * this.scaleX;
        },
        getScaledHeight() {
            return this.height * this.scaleX;
        },
        getCenterPoint() {
            return this.center;
        },
        setPositionByOrigin(point) {
            this.center = point;
        },
        setCoords() {},
    };
}

describe('whiteboard layout', () => {
    describe('object placement', () => {
        let context;

        beforeEach(() => {
            const objects = [];
            context = {
                fabric: { Point },
                objects,
                // 1920x1080 board shown at zoom 0.5
                wbCanvas: {
                    viewportTransform: [0.5, 0, 0, 0.5, 0, 0],
                    getZoom: () => 0.5,
                    getWidth: () => 960,
                    getHeight: () => 540,
                    getObjects: () => objects,
                },
            };
            vm.createContext(context);
            vm.runInContext(['wbGetVisibleSceneRect', 'wbFitImage', 'wbPlaceObject'].map(extract).join('\n'), context);
        });

        it('centers new objects on the visible board and offsets repeated inserts', () => {
            const first = makeObject(150, 100);
            context.wbPlaceObject(first);
            context.objects.push(first);
            const second = makeObject(150, 100);
            context.wbPlaceObject(second);

            assert.deepEqual([first.center.x, first.center.y], [960, 540]);
            assert.deepEqual([second.center.x, second.center.y], [984, 564]);
        });

        it('ignores non-interactive objects when looking for a free spot', () => {
            context.objects.push({ evented: false, getCenterPoint: () => new Point(960, 540) });
            const obj = makeObject(150, 100);
            context.wbPlaceObject(obj);

            assert.deepEqual([obj.center.x, obj.center.y], [960, 540]);
        });

        it('fits large images into half the board, keeps small ones, and keeps them on the board', () => {
            const large = makeObject(4000, 3000);
            context.wbFitImage(large);
            context.wbPlaceObject(large, { x: 1900, y: 1000 });
            const small = makeObject(200, 100);
            context.wbFitImage(small);

            assert.equal(large.scaleX, 0.18);
            assert.deepEqual([large.center.x, large.center.y], [1920 - 360, 1080 - 270]);
            assert.equal(small.scaleX, 1);
        });

        it('stacks PDF pages below the first one, in order, and selects them all', () => {
            let selected = null;
            const added = [];
            Object.assign(context, {
                wbPlaceObject: (obj) => obj.setPositionByOrigin(new Point(960, 540)),
                whiteboardResetAllMode: () => {},
                whiteboardIsObjectMode: () => {},
            });
            context.fabric.ActiveSelection = class {
                constructor(objects) {
                    this.objects = objects;
                }
            };
            Object.assign(context.wbCanvas, {
                add: (obj) => added.push(obj),
                setActiveObject: (obj) => (selected = obj),
                requestRenderAll: () => {},
            });
            vm.runInContext(extract('wbAddPdfPages'), context);

            const pages = [makeObject(612, 792), makeObject(842, 595), makeObject(612, 792)];
            context.wbAddPdfPages(pages);

            assert.deepEqual(
                pages.map((p) => [p.center.x, p.center.y]),
                [
                    [960, 540],
                    [960, 540 + 396 + 40 + 297.5],
                    [960, 540 + 396 + 40 + 595 + 40 + 396],
                ]
            );
            assert.deepEqual(added, pages);
            assert.deepEqual(selected.objects, pages);
        });
    });

    describe('sizing', () => {
        function setup({ editing = false } = {}) {
            const listeners = {};
            const canvasListeners = {};
            const context = {
                sizes: 0,
                editing,
                wbIsOpen: true,
                window: {
                    innerWidth: 844,
                    innerHeight: 390,
                    addEventListener: (type, handler) => (listeners[type] = handler),
                },
                requestAnimationFrame: (fn) => fn(),
                cancelAnimationFrame: () => {},
                setTimeout: () => {},
                whiteboardDropdownMenu: { style: {} },
                setupWhiteboardCanvasSize() {
                    context.sizes++;
                },
            };
            context.wbCanvas = {
                getActiveObject: () => ({ isEditing: context.editing }),
                on: (type, handler) => (canvasListeners[type] = handler),
            };
            vm.createContext(context);
            vm.runInContext(`${extract('setupWhiteboardResizeListener')}\nsetupWhiteboardResizeListener();`, context);
            return { context, listeners, canvasListeners };
        }

        it('keeps the board steady when the keyboard opens while editing text, then fits it afterwards', () => {
            const { context, listeners, canvasListeners } = setup({ editing: true });
            context.window.innerHeight = 220;
            listeners.resize();
            assert.equal(context.sizes, 0);

            context.editing = false;
            canvasListeners['text:editing:exited']();
            assert.equal(context.sizes, 1);
        });

        it('still resizes while editing when the width changes (rotation)', () => {
            const { context, listeners } = setup({ editing: true });
            context.window.innerWidth = 390;
            listeners.resize();
            assert.equal(context.sizes, 1);
        });

        function toggle(isMobileDevice) {
            const context = {
                sizes: 0,
                pins: [],
                restores: 0,
                wbIsOpen: false,
                wbIsPinned: false,
                wbIsBgTransparent: false,
                isMobileDevice,
                isApplyingParticipantViewMode: false,
                settingsExtraMenu: null,
                playSound() {},
                screenReaderAccessibility: { announceMessage() {} },
                whiteboard: { classList: { toggle() {} } },
                centerWhiteboard() {},
                setupWhiteboardCanvasSize() {
                    context.sizes++;
                },
                scheduleParticipantViewRestore() {
                    context.restores++;
                },
                pinWhiteboard(silent) {
                    context.pins.push(silent ? 'pin-silent' : 'pin');
                    context.wbIsPinned = true;
                },
                unpinWhiteboard() {
                    // A manual unpin falls back to grid; closing the board must not
                    context.pins.push(context.isApplyingParticipantViewMode ? 'unpin' : 'unpin-to-grid');
                    context.wbIsPinned = false;
                },
            };
            vm.createContext(context);
            vm.runInContext(
                `${extract('unpinClosedContent')}\n${extract('toggleWhiteboard')}\ntoggleWhiteboard();\ntoggleWhiteboard();`,
                context
            );
            return context;
        }

        it('fits the board to the current viewport when it opens', () => {
            assert.equal(toggle(true).sizes, 1);
        });

        it('opens pinned on desktop and unpins on close, floating on mobile', () => {
            assert.deepEqual(toggle(false).pins, ['pin-silent', 'unpin']);
            assert.deepEqual(toggle(true).pins, []);
        });

        it('brings the selected participant view back on close instead of switching to grid', () => {
            const context = toggle(false);
            assert.equal(context.restores, 1);
            assert.equal(context.isApplyingParticipantViewMode, false, 'the guard flag is released');
            assert.equal(toggle(true).restores, 0);
        });

        function resize(isViewportCustom, pinnedHost = null) {
            const calls = [];
            const size = { width: 1000, height: 600 };
            const context = {
                wbIsViewportCustom: isViewportCustom,
                window: { innerWidth: 1220, innerHeight: 900 },
                getWhiteboardChromeSize: () => ({ width: 20, height: 80 }),
                wbGetPinnedHostSize: () => pinnedHost,
                setWhiteboardSize: () => {},
                centerWhiteboard: () => {},
                wbSetViewport: (vpt) => calls.push(['view', vpt]),
                wbFitBoard: () => calls.push(['fit']),
            };
            context.wbCanvas = {
                viewportTransform: [2, 0, 0, 2, -100, -50],
                getWidth: () => size.width,
                getHeight: () => size.height,
                setDimensions: (dims) => Object.assign(size, dims),
                calcOffset: () => {},
            };
            vm.createContext(context);
            vm.runInContext(`${extract('setupWhiteboardCanvasSize')}\nsetupWhiteboardCanvasSize();`, context);
            return { calls, size };
        }

        it('fills the popup and keeps the view center and zoom once the user zoomed or panned', () => {
            const { calls, size } = resize(true);
            // Canvas grows from 1000x600 to 1180x800: shift by half the growth, same zoom
            assert.deepEqual(size, { width: 1180, height: 800 });
            assert.deepEqual(calls, [['view', [2, 0, 0, 2, -10, 50]]]);
        });

        it('keeps fitting the board on resize until the user zooms or pans', () => {
            assert.deepEqual(resize(false).calls, [['fit']]);
        });

        it('fills the pinned area instead of the viewport when pinned in the video layout', () => {
            assert.deepEqual(resize(false, { width: 820, height: 500 }).size, { width: 800, height: 420 });
        });
    });

    describe('viewport math', () => {
        let context;

        beforeEach(() => {
            context = { wbMinZoom: 0.05, wbMaxZoom: 20 };
            vm.createContext(context);
            vm.runInContext(
                ['wbClampZoom', 'wbGetFitTransform', 'wbGetZoomTransform'].map(extract).join('\n'),
                context
            );
        });

        it('zooms around a point, keeping the scene point under it fixed', () => {
            const vpt = context.wbGetZoomTransform([0.5, 0, 0, 0.5, 10, 20], { x: 110, y: 70 }, 2);
            // Scene (200, 100) was under (110, 70) and still is
            assert.deepEqual([200 * vpt[0] + vpt[4], 100 * vpt[3] + vpt[5]], [110, 70]);
            assert.equal(vpt[0], 2);
        });

        it('fits a scene rect centered in the canvas, within the zoom limits', () => {
            const board = { left: 0, top: 0, width: 1920, height: 1080 };
            assert.deepEqual(Array.from(context.wbGetFitTransform(board, 960, 1000)), [0.5, 0, 0, 0.5, 0, 230]);

            const tiny = { left: 100, top: 100, width: 10, height: 10 };
            assert.equal(context.wbGetFitTransform(tiny, 1000, 1000)[0], 20);
            assert.equal(context.wbGetFitTransform(tiny, 1000, 1000, 0, 1)[0], 1);
        });
    });
});
