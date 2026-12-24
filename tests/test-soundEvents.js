'use strict';

// npx mocha tests/test-soundEvents.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

function loadSoundEvents() {
    const window = {};
    vm.runInNewContext(read('public/js/soundEvents.js'), { window, performance });
    return window.SoundEvents;
}

describe('SoundEvents (meeting sounds per event)', () => {
    let soundEvents;

    beforeEach(() => {
        soundEvents = loadSoundEvents();
    });

    it('follows locked, user choice, then the server default', () => {
        const isEnabled = (state) => soundEvents.isEnabled('chatPublic', state);
        assert.equal(isEnabled({}), true);
        assert.equal(isEnabled({ config: { chatPublic: false } }), false);
        assert.equal(isEnabled({ config: { chatPublic: false }, choices: { chatPublic: true } }), true);
        assert.equal(isEnabled({ config: { chatPublic: true }, choices: { chatPublic: false } }), false);
        assert.equal(isEnabled({ config: { chatPublic: false, locked: true }, choices: { chatPublic: true } }), false);
    });

    it('plays one chat sound per interval, without private messages being hidden by public ones', () => {
        const state = { config: { chatInterval: 5 } };
        const play = (event, now) => soundEvents.shouldPlay('chatMessage', event, state, now);
        assert.equal(play('chatPublic', 0), true);
        assert.equal(play('chatPublic', 4999), false);
        assert.equal(play('chatPrivate', 4999), true);
        assert.equal(play('chatPublic', 5000), true);
    });

    it('does not limit the other events, nor the chat when the interval is 0', () => {
        assert.equal(soundEvents.shouldPlay('raiseHand', undefined, {}, 0), true);
        assert.equal(soundEvents.shouldPlay('raiseHand', undefined, {}, 1), true);
        const state = { config: { chatInterval: 0 } };
        assert.equal(soundEvents.shouldPlay('chatMessage', 'chatPrivate', state, 0), true);
        assert.equal(soundEvents.shouldPlay('chatMessage', 'chatPrivate', state, 0), true);
    });

    it('never silences alerts and notices through the events', () => {
        const config = Object.fromEntries(soundEvents.EVENTS.map((event) => [event, false]));
        assert.equal(soundEvents.shouldPlay('alert', undefined, { config }), true);
        assert.equal(soundEvents.shouldPlay('newMessage', 'notice', { config }), true);
        assert.equal(soundEvents.shouldPlay('newMessage', undefined, { config }), false);
    });

    it('only plays sound files that exist', () => {
        const calls = [...read('public/js/client.js').matchAll(/\bplaySound\('(\w+)'(, options)?/g)];
        const missing = calls
            .map(([, name, isEmoji]) => `public/sounds/${isEmoji ? 'emoji/' : ''}${name}.mp3`)
            .filter((file) => !fs.existsSync(path.join(ROOT, file)));
        assert.ok(calls.length);
        assert.deepEqual(missing, []);
    });

    it('has a settings switch and a server default for every event', () => {
        const switches = [...read('public/views/client.html').matchAll(/data-sound-event="(\w+)"/g)].map((m) => m[1]);
        assert.deepEqual(switches, [...soundEvents.EVENTS]);
        const config = read('app/src/config.template.js');
        const env = read('.env.template');
        soundEvents.EVENTS.forEach((event) => {
            const [, name] = config.match(
                new RegExp(`${event}: getEnvBoolean\\(process\\.env\\.(SOUND_\\w+), true\\)`)
            );
            assert.match(env, new RegExp(`^${name}=true`, 'm'));
        });
    });
});
