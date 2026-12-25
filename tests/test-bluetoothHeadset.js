'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const client = fs.readFileSync(path.join(__dirname, '../public/js/client.js'), 'utf8');

function extractFunction(name) {
    const start = client.search(new RegExp(`^(async )?function ${name}\\(`, 'm'));
    assert.notEqual(start, -1, `${name} not found`);
    const end = client.indexOf('\n}\n', start);
    return client.slice(start, end + 3);
}

function createContext() {
    const timers = new Map();
    const context = {
        console: { log() {} },
        setTimeout: (fn) => {
            const id = timers.size + 1;
            timers.set(id, fn);
            return id;
        },
        clearTimeout: (id) => timers.delete(id),
        runTimers: () => [...timers.values()].forEach((fn) => fn()),
        audioMenu: null,
        initBluetoothHint: { hidden: true },
        bluetoothHint: { hidden: true },
        initMicrophoneSelect: { options: [], selectedIndex: -1 },
        audioInputSelect: { options: [], selectedIndex: -1 },
    };
    vm.createContext(context);
    vm.runInContext(
        [
            'const BLUETOOTH_HINT_DURATION = 8000;',
            'const bluetoothWarnedMics = new Set();',
            'let bluetoothHintTimer = null;',
            extractFunction('showBluetoothHint'),
            extractFunction('hideBluetoothHint'),
            extractFunction('isLowQualityBluetoothMic'),
            extractFunction('getSelectedOptionText'),
            extractFunction('detectBluetoothHeadset'),
        ].join('\n'),
        context
    );
    return context;
}

function select(ctx, el, text) {
    ctx[el].options = [{ text }];
    ctx[el].selectedIndex = 0;
}

describe('Bluetooth headset detection', () => {
    const ctx = createContext();

    it('does not flag wired, USB or dongle headsets', () => {
        for (const name of [
            'Headset Microphone (Jabra Evolve2 30)',
            'Headset Microphone (Jabra Link 380)',
            'Microphone (Jabra SPEAK 510 USB)',
            'Headset Microphone (Poly Blackwire 3220 Series)',
            'Headset (Logitech USB Headset H390)',
            'Logitech USB Headset Mono',
            'Echo Cancelling Speakerphone (Jabra Speak 750)',
            'MacBook Pro Microphone',
            'Default',
            '',
        ]) {
            assert.equal(ctx.isLowQualityBluetoothMic(name), false, name);
        }
    });

    it('flags Bluetooth hands-free profiles', () => {
        for (const name of [
            'Headset (WH-1000XM4 Hands-Free AG Audio)',
            'Headset (Jabra Evolve2 65 Hands-Free)',
            'Headset (bluez_input.XX)',
            'HSP/HFP Headset',
            'Bluetooth SCO',
            'Bluetooth headset',
            'AirPods Pro',
        ]) {
            assert.equal(ctx.isLowQualityBluetoothMic(name), true, name);
        }
    });

    it('shows a timed hint once per device', () => {
        const ctx = createContext();
        select(ctx, 'initMicrophoneSelect', 'Headset Microphone (Jabra Evolve2 30)');
        ctx.detectBluetoothHeadset(true);
        assert.equal(ctx.initBluetoothHint.hidden, true);

        select(ctx, 'initMicrophoneSelect', 'AirPods Pro');
        ctx.detectBluetoothHeadset(true);
        assert.equal(ctx.initBluetoothHint.hidden, false);
        assert.equal(ctx.bluetoothHint.hidden, true);

        ctx.runTimers();
        assert.equal(ctx.initBluetoothHint.hidden, true);

        select(ctx, 'audioInputSelect', 'AirPods Pro');
        ctx.detectBluetoothHeadset();
        assert.equal(ctx.bluetoothHint.hidden, true);
    });

    it('hides the hint as soon as another microphone is selected', () => {
        const ctx = createContext();
        select(ctx, 'audioInputSelect', 'AirPods Pro');
        ctx.detectBluetoothHeadset();
        assert.equal(ctx.bluetoothHint.hidden, false);

        select(ctx, 'audioInputSelect', 'MacBook Pro Microphone');
        ctx.detectBluetoothHeadset();
        assert.equal(ctx.bluetoothHint.hidden, true);
    });
});
