'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const client = fs.readFileSync(path.join(__dirname, '../public/js/client.js'), 'utf8');
const start = client.indexOf('function showPermissionHintIfNeeded()');
const source = client.slice(start, client.indexOf('\n}\n', start) + 3);

describe('loading card permission hint', () => {
    let message;

    function run(query) {
        message = { hidden: true };
        const context = vm.createContext({
            navigator: { permissions: query && { query } },
            getId: () => message,
        });
        vm.runInContext(source, context);
        return context.showPermissionHintIfNeeded();
    }

    const settle = () => new Promise((resolve) => setImmediate(resolve));

    it('stays hidden when access is already granted or denied', async () => {
        run(async ({ name }) => ({ state: name === 'camera' ? 'granted' : 'denied' }));
        await settle();
        assert.equal(message.hidden, true);
    });

    it('shows while one permission is pending and hides when the requests are done', async () => {
        const done = run(async ({ name }) => ({ state: name === 'camera' ? 'granted' : 'prompt' }));
        await settle();
        assert.equal(message.hidden, false);
        done();
        assert.equal(message.hidden, true);
    });

    it('shows when the browser cannot report permissions', async () => {
        run(undefined);
        await settle();
        assert.equal(message.hidden, false);
    });

    it('does not show if the requests finish before the permission check', async () => {
        const done = run(async () => ({ state: 'prompt' }));
        done();
        await settle();
        assert.equal(message.hidden, true);
    });
});
