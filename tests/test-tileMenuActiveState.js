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
        context = vm.createContext({ window: dom.window, document, Event: dom.window.Event, setTimeout, clearTimeout });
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

        pin.style.color = 'lime';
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
});
