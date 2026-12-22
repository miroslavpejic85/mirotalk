'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');

const clientSource = fs.readFileSync(path.join(__dirname, '..', 'public/js/client.js'), 'utf8');
const start = clientSource.indexOf('function createDropdownItem(');
const end = clientSource.indexOf('function playRemoteAudio(', start);
const dropdownSource = clientSource.slice(start, end);

describe('video tile options menu active state', () => {
    let dom;
    let document;
    let context;

    beforeEach(() => {
        assert.ok(start > -1 && end > start, 'dropdown helpers must exist in client.js');
        dom = new JSDOM('<!doctype html><html><body></body></html>');
        document = dom.window.document;
        context = vm.createContext({
            window: dom.window,
            document,
            Event: dom.window.Event,
            MutationObserver: dom.window.MutationObserver,
            setTimeout,
            clearTimeout,
        });
        vm.runInContext(dropdownSource, context);
    });

    afterEach(() => dom.window.close());

    it('highlights enabled toggles each time the menu opens', () => {
        const pin = document.createElement('button');
        const mirror = document.createElement('button');
        const video = document.createElement('video');
        const menu = document.createElement('div');
        const trigger = document.createElement('div');
        const button = document.createElement('button');
        trigger.appendChild(button);
        menu.append(
            context.createResponsiveDropdownItem(pin, 'Pin Video'),
            context.createDropdownItem(mirror, 'Mirror', menu, null, () => video.classList.contains('mirror'))
        );
        document.body.append(pin, trigger, menu);
        context.handleDropdownEvents(trigger, button, menu);
        const [pinItem, mirrorItem] = menu.children;
        const open = () => trigger.dispatchEvent(new dom.window.Event('mouseenter'));

        open();
        assert.equal(pinItem.classList.contains('active'), false);
        assert.equal(mirrorItem.classList.contains('active'), false);

        pin.style.color = 'var(--state-on)';
        video.classList.add('mirror');
        open();
        assert.equal(pinItem.classList.contains('active'), true);
        assert.equal(mirrorItem.classList.contains('active'), true);

        pin.style.color = 'white';
        video.classList.remove('mirror');
        open();
        assert.equal(pinItem.classList.contains('active'), false);
        assert.equal(mirrorItem.classList.contains('active'), false);
    });

    it('keeps the video header shown while its menu (portaled to <body>) is open', async () => {
        const header = document.createElement('div');
        const trigger = document.createElement('div');
        const button = document.createElement('button');
        const menu = document.createElement('div');
        header.className = 'navbar';
        trigger.appendChild(button);
        document.body.append(menu);
        context.handleDropdownEvents(trigger, button, menu);
        // Like the tile builders, the dropdown joins the header after its events are wired
        header.appendChild(trigger);
        document.body.appendChild(header);
        const flush = () => new Promise((resolve) => setImmediate(resolve));

        trigger.dispatchEvent(new dom.window.Event('mouseenter'));
        await flush();
        assert.equal(header.classList.contains('menu-open'), true);

        menu.classList.remove('show');
        await flush();
        assert.equal(header.classList.contains('menu-open'), false);
    });
});
