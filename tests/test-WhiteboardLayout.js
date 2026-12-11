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

        it('ignores non-interactive objects such as the grid when looking for a free spot', () => {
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

        it('fits the board to the current viewport when it opens', () => {
            const context = {
                sizes: 0,
                wbIsOpen: false,
                wbIsBgTransparent: false,
                isMobileDevice: false,
                playSound() {},
                screenReaderAccessibility: { announceMessage() {} },
                whiteboard: { classList: { toggle() {} } },
                centerWhiteboard() {},
                setupWhiteboardCanvasSize() {
                    context.sizes++;
                },
            };
            vm.createContext(context);
            vm.runInContext(`${extract('toggleWhiteboard')}\ntoggleWhiteboard();\ntoggleWhiteboard();`, context);
            assert.equal(context.sizes, 1);
        });
    });
});
