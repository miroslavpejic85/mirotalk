'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const clientSource = read('public/js/client.js');
const themeSource = clientSource.slice(
    clientSource.indexOf('let themeMap = {'),
    clientSource.indexOf('/**\n * Set custom theme')
);

describe('light theme', () => {
    let dom;
    let api;

    beforeEach(() => {
        dom = new JSDOM('<!doctype html><html><body><em-emoji-picker></em-emoji-picker></body></html>', {
            runScripts: 'outside-only',
        });
        dom.window.eval(
            `function setSwalTheme() {}\nfunction setSP(key, value) { document.documentElement.style.setProperty(key, value); }\n${themeSource}\nwindow.api = { themeMap, applyThemeVars };`
        );
        api = dom.window.api;
    });

    afterEach(() => dom.window.close());

    it('turns the light scheme on, and off again with the next theme', () => {
        const root = dom.window.document.documentElement;
        const picker = dom.window.document.querySelector('em-emoji-picker');

        api.applyThemeVars(api.themeMap.light);
        assert.equal(root.dataset.scheme, 'light');
        assert.equal(root.style.getPropertyValue('--surface-bg'), '#ffffff');
        assert.equal(picker.getAttribute('theme'), 'light');

        api.applyThemeVars(api.themeMap.dark);
        assert.equal(root.dataset.scheme, 'dark');
        assert.equal(root.style.getPropertyValue('--surface-bg'), '');
        assert.equal(root.style.getPropertyValue('color-scheme'), '');
        assert.equal(picker.getAttribute('theme'), 'dark');
    });

    it('points every card to its theme, whatever the order of the cards', () => {
        const { document } = new JSDOM(read('public/views/client.html')).window;
        const names = Object.keys(api.themeMap);
        const options = [...document.querySelectorAll('#mirotalkTheme option')].map((option) => option.value);
        const cards = [...document.querySelectorAll('.theme-card[data-index]')];

        // The index is what the browser saves: new themes go last, only the cards can move
        assert.deepEqual(options, names);
        assert.equal(cards.length, names.length);
        for (const card of cards) assert.equal(names[card.dataset.index], card.dataset.theme);
    });
});
