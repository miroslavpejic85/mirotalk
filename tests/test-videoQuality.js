'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const sinon = require('sinon');
const { JSDOM } = require('jsdom');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', 'public', file), 'utf8');
const source = read('js/client.js');
const html = read('views/client.html');

const extractFunction = (name) => {
    const start = source.search(new RegExp(`(async )?function ${name}\\(`));
    return source.slice(start, source.indexOf('\n}', start) + 2);
};

describe('video quality options', () => {
    let select, limit;

    beforeEach(() => {
        select = new JSDOM(
            html.match(/<select\s+id="videoQuality"[\s\S]*?<\/select>/)[0]
        ).window.document.querySelector('select');
        const context = vm.createContext({
            console: { log() {}, warn() {} },
            videoQualitySelect: select,
            videoQualitySelectedIndex: 0,
            videoMaxFrameRate: 30,
            conferenceProfile: { videoResolution: 'hd' },
            forceCamMaxResolutionAndFps: false,
            getVideoTrack: (stream) => stream.getVideoTracks()[0],
        });
        for (const name of ['getResolutionMap', 'getVideoConstraints', 'limitVideoQualityToCamera']) {
            vm.runInContext(extractFunction(name), context);
        }
        limit = context.limitVideoQualityToCamera;
    });

    const createStream = (capabilities) => {
        const track = { applyConstraints: sinon.stub().resolves() };
        if (capabilities) track.getCapabilities = () => capabilities;
        return { track, getVideoTracks: () => [track] };
    };
    const camera = (width, height) => createStream({ width: { min: 1, max: width }, height: { min: 1, max: height } });
    const offered = () => [...select.options].filter((o) => !o.hidden && !o.disabled).map((o) => o.value);
    const all = ['default', 'qvga', 'vga', 'hd', 'fhd', '2k', '4k', '6k', '8k'];

    it('offers only the qualities up to the camera maximum', async () => {
        await limit(camera(1920, 1080));
        assert.deepEqual(offered(), ['default', 'qvga', 'vga', 'hd', 'fhd']);
    });

    it('supports cameras reporting portrait capabilities', async () => {
        await limit(camera(1080, 1920));
        assert.deepEqual(offered(), ['default', 'qvga', 'vga', 'hd', 'fhd']);
    });

    it('offers every quality again when the browser does not report the capabilities', async () => {
        for (const stream of [createStream(), createStream({})]) {
            await limit(camera(640, 480));
            assert.deepEqual(offered(), ['default', 'qvga', 'vga']);
            await limit(stream);
            assert.deepEqual(offered(), all);
        }
    });

    it('keeps the selected quality when the new camera supports it', async () => {
        select.value = 'hd';
        const stream = camera(1280, 720);
        await limit(stream);
        assert.equal(select.value, 'hd');
        sinon.assert.notCalled(stream.track.applyConstraints);
    });

    it('goes back to the default quality when the new camera does not support the selected one', async () => {
        select.value = '4k';
        const stream = camera(1920, 1080);
        await limit(stream);
        assert.equal(select.value, 'default');
        sinon.assert.calledOnce(stream.track.applyConstraints);
        assert.equal(stream.track.applyConstraints.firstCall.args[0].width.ideal, 1280);
    });
});
