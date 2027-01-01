'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const clientJs = read('public/js/client.js');
const clientHtml = read('public/views/client.html');

function extractFunction(name) {
    const declaration = clientJs.indexOf(`function ${name}(`);
    const start = clientJs.slice(declaration - 6, declaration) === 'async ' ? declaration - 6 : declaration;
    return clientJs.slice(start, clientJs.indexOf('\n}', declaration) + 2);
}

function createTrack(id) {
    const track = { id, kind: 'video', readyState: 'live', stop: () => (track.readyState = 'ended') };
    return track;
}

class FakeStream {
    constructor(tracks) {
        this.tracks = tracks;
    }
    getVideoTracks() {
        return this.tracks;
    }
    getTracks() {
        return this.tracks;
    }
}

// The real engine keeps its output track while it is live, whatever the source
class FakeEngine {
    constructor() {
        this.active = false;
        this.sources = [];
        this.output = null;
    }
    isActive() {
        return this.active;
    }
    async setSourceTrack(track) {
        if (this.beforeStart) await this.beforeStart();
        if (this.failing) throw new Error('No WebGL');
        this.sources.push(track.id);
        if (this.output?.readyState !== 'live') this.output = createTrack(`effects-${this.sources.length}`);
        return this.output;
    }
    stop() {
        this.output?.stop();
    }
}

describe('video effects on the camera', () => {
    let context;
    let engine;
    let camera;
    let errors;

    const sentTrack = () => context.localVideoMediaStream.getVideoTracks()[0];
    const turnEffects = (on) => {
        engine.active = on;
        return context.refreshVideoEffects();
    };
    const setBackground = (on) => {
        context.background = on;
        return context.applyCameraBackground();
    };

    beforeEach(() => {
        engine = new FakeEngine();
        camera = createTrack('camera');
        errors = 0;
        const stream = new FakeStream([camera]);
        context = vm.createContext({
            console: { error() {}, warn() {} },
            MediaStream: FakeStream,
            videoEffects: engine,
            cameraEffects: null,
            cameraQueue: Promise.resolve(),
            background: false,
            myVideoStatus: true,
            localVideoMediaStream: stream,
            initStream: null,
            myVideo: { srcObject: stream },
            initVideo: {},
            sent: [],
            getVideoTrack: (value) => value?.getVideoTracks()[0],
            refreshMyStreamToPeers: async (value) => context.sent.push(value.getVideoTracks()[0].id),
            swapCameraBackground: async () => false,
            // First stage: a processed track while the background is on
            prepareCameraBackground: async (value) => {
                context.cameraEffects?.stop(false);
                context.cameraEffects = null;
                if (!context.background) return value;
                const cameraTrack = value.getVideoTracks()[0];
                const outputTrack = createTrack('background');
                context.cameraEffects = {
                    cameraTrack,
                    outputTrack,
                    stop(stopCamera = true) {
                        outputTrack.stop();
                        if (stopCamera) cameraTrack.stop();
                    },
                };
                return new FakeStream([outputTrack]);
            },
            updateVideoEffectsControls() {},
            showVideoEffectsError: () => errors++,
        });
        vm.runInContext(`${read('public/js/videoEffectsStage.js')}; this.Stage = VideoEffectsStage;`, context);
        context.videoEffectsStage = new context.Stage(engine);
        for (const name of [
            'queueCameraTask',
            'prepareCamera',
            'getCameraTrack',
            'getCameraBaseTrack',
            'stopCameraPipeline',
            'attachCameraBackgroundStream',
            'applyCameraBackground',
            'applyVideoEffects',
            'refreshVideoEffects',
            'stopVideoTracks',
        ]) {
            vm.runInContext(extractFunction(name), context);
        }
    });

    it('sends the processed track while an effect is on, then the same camera again', async () => {
        await turnEffects(true);
        assert.equal(sentTrack(), engine.output);
        assert.equal(context.myVideo.srcObject, context.localVideoMediaStream);
        await turnEffects(false);
        assert.equal(sentTrack(), camera);
        assert.equal(camera.readyState, 'live');
        assert.deepEqual(context.sent, ['effects-1', 'camera']);
    });

    it('keeps the sent track when the background changes under an effect', async () => {
        await turnEffects(true);
        const processed = sentTrack();
        await setBackground(true);
        await setBackground(false);
        assert.deepEqual(engine.sources, ['camera', 'background', 'camera']);
        assert.equal(sentTrack(), processed);
        assert.equal(processed.readyState, 'live');
        assert.equal(context.getCameraTrack(), camera);
    });

    it('goes back to the background, not to the plain camera, when only the effects are turned off', async () => {
        await setBackground(true);
        await turnEffects(true);
        await turnEffects(false);
        assert.equal(sentTrack().id, 'background');
        assert.equal(sentTrack().readyState, 'live');
    });

    it('releases the camera behind every combination of stages when it is turned off', async () => {
        for (const [background, effects] of [
            [false, true],
            [true, true],
            [true, false],
        ]) {
            camera = createTrack('camera');
            engine.active = effects;
            context.background = background;
            context.localVideoMediaStream = await context.prepareCamera(new FakeStream([camera]));
            await context.stopVideoTracks(context.localVideoMediaStream);
            assert.equal(camera.readyState, 'ended', `background ${background}, effects ${effects}`);
            assert.equal(sentTrack().readyState, 'ended');
            assert.equal(context.videoEffectsStage.source, null);
            assert.equal(context.cameraEffects, null);
        }
    });

    it('does not stop the camera for a stream that is not the camera', async () => {
        await turnEffects(true);
        await context.stopVideoTracks(new FakeStream([createTrack('screen')]));
        assert.equal(camera.readyState, 'live');
        assert.equal(sentTrack().readyState, 'live');
    });

    it('sends nothing when the camera is turned off while the effects are starting', async () => {
        engine.beforeStart = () => context.stopVideoTracks(context.localVideoMediaStream);
        await turnEffects(true);
        assert.deepEqual(context.sent, []);
        assert.equal(context.videoEffectsStage.source, null);
        assert.equal(engine.output.readyState, 'ended');
    });

    it('applies the selection to the next camera when the camera is off', async () => {
        await context.stopVideoTracks(context.localVideoMediaStream);
        context.myVideoStatus = false;
        await turnEffects(true);
        assert.deepEqual(engine.sources, []);
        const stream = await context.prepareCamera(new FakeStream([createTrack('new-camera')]));
        assert.equal(stream.getVideoTracks()[0], engine.output);
    });

    it('keeps sending the camera when the effects cannot start, and later changes still run', async () => {
        engine.failing = true;
        await turnEffects(true);
        assert.equal(sentTrack(), camera);
        assert.equal(camera.readyState, 'live');
        assert.equal(errors, 1);
        engine.failing = false;
        await turnEffects(true);
        assert.equal(sentTrack(), engine.output);
    });
});

describe('video effects badges', () => {
    it('shows the wand on the camera button and the tile badge only while an effect is on the camera', () => {
        const { window } = new JSDOM('<div id="myVideoWrap"></div><button id="videoEffectsOffBtn" hidden></button>');
        const { document } = window;
        const context = vm.createContext({
            window,
            document,
            getId: (id) => document.getElementById(id),
            videoEffectsOffBtn: document.getElementById('videoEffectsOffBtn'),
            tabVideoEffectsBtn: { disabled: false },
            isVideoEffectsAvailable: () => true,
            backgroundEffectsBusy: false,
            cameraEffects: null,
            videoEffectsStage: { source: null },
            myVideoStatus: true,
            isButtonsVisible: true,
        });
        vm.runInContext(extractFunction('updateVideoEffectsBadge'), context);
        const shown = () => {
            context.updateVideoEffectsBadge();
            return [!context.videoEffectsOffBtn.hidden, document.querySelectorAll('.vfx-on-badge').length];
        };
        assert.deepEqual(shown(), [false, 0]);
        context.videoEffectsStage.source = {};
        assert.deepEqual(shown(), [true, 1]);
        assert.deepEqual(shown(), [true, 1]);
        // The background and auto framing count too
        context.videoEffectsStage.source = null;
        context.cameraEffects = {};
        assert.deepEqual(shown(), [true, 1]);
        context.myVideoStatus = false;
        assert.deepEqual(shown(), [false, 0]);
    });
});

describe('visual effects panel', () => {
    let window;
    let toasts;

    // The engine scripts, in the order of the page
    beforeEach(() => {
        toasts = [];
        window = new JSDOM('<!doctype html><body><div id="drawer"></div></body>', {
            url: 'https://localhost/join/test',
            runScripts: 'outside-only',
        }).window;
        window.userLog = (...args) => toasts.push(args);
        window.console.error = () => {};
        const scripts = [...clientHtml.matchAll(/src="\.\.\/(video-effects\/[^"]+|js\/videoEffectsPanel\.js)"/g)];
        for (const [, src] of scripts) {
            const isPanel = src.startsWith('js/');
            window.eval(read(`public/${src}`) + (isPanel ? '\nwindow.VideoEffectsPanel = VideoEffectsPanel;' : ''));
        }
    });

    afterEach(() => window.close());

    it('has every picture and model of the effects it lists', () => {
        const effects = new window.MiroTalkVideoEffects({ assetBaseUrl: 'https://localhost/video-effects/' });
        const assets = new Set();
        for (const file of fs.readdirSync(path.join(__dirname, '../public/video-effects/effects'))) {
            const source = read(`public/video-effects/effects/${file}`);
            for (const [asset] of source.matchAll(/assets\/[\w./-]+\.(?:svg|webp|glb)/g)) assets.add(asset);
        }
        assert.ok(effects.getEffects().length > 40);
        assert.ok(assets.size > 100);
        const missing = [...assets].filter((a) => !fs.existsSync(path.join(__dirname, '../public/video-effects', a)));
        assert.deepEqual(missing, []);
    });

    it('shows a loading error in the panel, not as a toast that would replace the pre-join dialog', async () => {
        const effects = new window.MiroTalkVideoEffects();
        effects.setEffect = async () => {
            throw new Error('offline');
        };
        const panel = new window.VideoEffectsPanel(effects);
        const drawer = window.document.getElementById('drawer');
        panel.mount(drawer);
        const status = drawer.querySelector('.vfx-status');
        await panel.selectEffect('crown');
        assert.equal(status.dataset.level, 'error');
        assert.match(status.textContent, /could not be loaded/);
        assert.deepEqual(toasts, []);
        await panel.selectPreset('sepia');
        assert.ok(status.classList.contains('hidden'));
        panel.destroy();
    });

    it('shows a tooltip on the tabs whose label is hidden', () => {
        const style = window.document.createElement('style');
        style.textContent = read('public/css/videoEffects.css');
        window.document.head.appendChild(style);
        window.tippy = (button, options) => (button.tooltip = options);
        const panel = new window.VideoEffectsPanel(new window.MiroTalkVideoEffects());
        const drawer = window.document.getElementById('drawer');
        const hover = (tab) => {
            const { content, onShow } = drawer.querySelector(`.vfx-tab[data-tab="${tab}"]`).tooltip;
            return onShow() === false ? null : content;
        };
        panel.mount(drawer);
        assert.equal(hover('avatar'), null);
        panel.mount(drawer, { compact: true });
        assert.equal(hover('face'), null);
        assert.equal(hover('avatar'), 'Avatars');
        drawer.querySelector('.vfx-tab[data-tab="avatar"]').click();
        assert.equal(hover('avatar'), null);
        assert.equal(hover('face'), 'Effects');
        panel.destroy();
    });

    it('hides the pre-join chips while the camera is off, and keeps the effect', async () => {
        const camera = { isOn: () => true };
        const panel = new window.VideoEffectsPanel(new window.MiroTalkVideoEffects(), { camera });
        const chips = window.document.getElementById('drawer');
        panel.mountActiveBar(chips);
        await panel.selectPreset('sepia');
        assert.ok(!chips.classList.contains('hidden'));
        camera.isOn = () => false;
        panel.sync();
        assert.ok(chips.classList.contains('hidden'));
        assert.equal(panel.engine.getState().filterPreset, 'sepia');
        camera.isOn = () => true;
        panel.sync();
        assert.ok(!chips.classList.contains('hidden'));
        panel.destroy();
    });

    describe('background and auto framing', () => {
        let panel;
        let background;
        let drawer;
        const custom = { url: 'blob:mine', video: true, thumbnail: null, custom: true };
        const card = (label) => drawer.querySelector(`.vfx-grid-backgrounds .vfx-card[aria-label="${label}"]`);
        const chips = () => [...drawer.querySelectorAll('.vfx-chip-open')].map((chip) => chip.textContent);

        beforeEach(() => {
            background = {
                mode: 'off',
                url: null,
                busy: false,
                framing: false,
                items: [custom, { url: 'beach.jpg', thumbnail: 'beach.jpg' }],
                isAvailable: () => true,
                isBusy: () => background.busy,
                getSelection: () => ({ mode: background.mode, url: background.url }),
                getItems: () => background.items,
                apply: async (mode, url = null) => Object.assign(background, { mode, url }),
                upload: async (file) => (background.uploaded = file.name),
                removeCustom: async () => background.items.shift(),
                isFramingAvailable: () => true,
                isFraming: () => background.framing,
                setFraming: async (enabled) => (background.framing = enabled),
            };
            panel = new window.VideoEffectsPanel(new window.MiroTalkVideoEffects(), { background });
            drawer = window.document.getElementById('drawer');
            panel.mount(drawer);
        });

        afterEach(() => panel.destroy());

        it('chooses a background, shows it as on, and removes it when chosen again', async () => {
            await panel.selectBackground('image:beach.jpg');
            assert.deepEqual([background.mode, background.url], ['image', 'beach.jpg']);
            assert.equal(card('Background image').getAttribute('aria-pressed'), 'true');
            assert.equal(card('Blur').getAttribute('aria-pressed'), 'false');
            assert.deepEqual(chips(), ['Background image']);
            await panel.selectBackground('blur');
            assert.deepEqual(chips(), ['Blur']);
            await panel.selectBackground('blur');
            assert.equal(background.mode, 'off');
            assert.deepEqual(chips(), []);
        });

        it('ignores choices while a background is loading', async () => {
            background.busy = true;
            panel.sync();
            assert.equal(card('Blur').disabled, true);
            await panel.selectBackground('blur');
            assert.equal(background.mode, 'off');
        });

        it('turns off the background and auto framing with the effects', async () => {
            await panel.selectBackground('blur');
            await panel.setAutoFraming(true);
            await panel.selectPreset('sepia');
            assert.deepEqual(chips(), ['Blur', 'Sepia', 'Auto framing']);
            assert.equal(drawer.querySelector('.vfx-toggle input').checked, true);
            await panel.turnOffAll();
            assert.deepEqual([background.mode, background.framing], ['off', false]);
            assert.deepEqual(chips(), []);
        });

        it('shows the poster of an uploaded video once made, and deletes it', async () => {
            assert.equal(card('Background video').querySelector('.vfx-thumb img'), null);
            background.items[0] = { ...custom, thumbnail: 'data:poster' };
            panel.sync();
            assert.equal(card('Background video').querySelector('.vfx-thumb img').getAttribute('src'), 'data:poster');
            await panel.removeCustomBackground();
            assert.equal(card('Background video'), null);
        });

        it('hides the tab, but not the effects, when backgrounds are not supported', () => {
            background.isAvailable = () => false;
            panel.mount(drawer);
            assert.equal(drawer.querySelector('[data-tab=background]'), null);
            assert.ok(drawer.querySelector('[data-tab=face]'));
        });
    });
});
