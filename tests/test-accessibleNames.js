'use strict';

// npx mocha tests/test-accessibleNames.js

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const clientSource = read('public/js/client.js');

function extractFunction(name) {
    const match = clientSource.match(new RegExp(`function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}\\n`));
    assert.ok(match, `${name} not found`);
    return match[0];
}

describe('accessible names', () => {
    it('names the toolbar buttons on mobile, where they have no tooltip', () => {
        const ids = ['audioBtn', 'videoBtn', 'screenShareBtn', 'myHandBtn', 'chatRoomBtn', 'mySettingsBtn'];
        const { window } = new JSDOM(ids.map((id) => `<button id="${id}"></button>`).join(''), {
            runScripts: 'outside-only',
        });
        window.eval(`
            var isMobileDevice = true, placement, bottomButtonsPlacement, useAudio = true, useVideo = true;
            var participantsBtn = null, participantViewButton = null, leaveRoomBtn = null, isPresenter = false;
            var btnsBarSelect = { options: [{ value: 'horizontal' }], selectedIndex: 0 };
            var countPeerConnections = () => 0;
            var tippy = () => { throw new Error('no tooltips on mobile'); };
            ${ids.map((id) => `var ${id} = document.getElementById('${id}');`).join('\n')}
            ${extractFunction('setTippy')}
            ${extractFunction('syncTooltipAriaLabel')}
            ${extractFunction('updateLeaveRoomTooltip')}
            ${extractFunction('refreshMainButtonsToolTipPlacement')}
            refreshMainButtonsToolTipPlacement();
        `);
        for (const id of ids) assert.ok(window.document.getElementById(id).getAttribute('aria-label'), id);
    });

    it('names every switch, slider and select of the settings', () => {
        const { document } = new JSDOM(read('public/views/client.html')).window;
        const controls = [
            ...document.querySelectorAll('#mySettings :is(select, input[type="checkbox"], input[type="range"])'),
        ];
        const unnamed = controls.filter(
            (el) => !el.matches('[aria-label], [aria-labelledby], [title]') && !el.labels.length
        );
        assert.ok(controls.length > 40);
        assert.deepEqual(
            unnamed.map((el) => el.id || el.outerHTML),
            []
        );
    });

    it('serves the 404 page with assets that resolve at any URL depth', () => {
        assert.doesNotMatch(read('public/views/404.html'), /(?:src|href)="\.\.?\//);
    });
});
