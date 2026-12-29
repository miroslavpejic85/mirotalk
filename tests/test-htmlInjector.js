const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { once } = require('events');

const HtmlInjector = require('../app/src/htmlInjector');

describe('test-htmlInjector', function () {
    this.timeout(10000);

    let directory;
    let injector;

    beforeEach(() => {
        directory = fs.mkdtempSync(path.join(os.tmpdir(), 'html-injector-'));
    });

    afterEach(async () => {
        await injector?.watcher?.close();
        fs.rmSync(directory, { recursive: true, force: true });
    });

    it('keeps the cached page while its file is missing and reloads it once restored', async () => {
        const page = path.join(directory, 'page.html');
        fs.writeFileSync(page, 'v1');
        injector = new HtmlInjector([page], {});
        await once(injector.watcher, 'ready');

        const removed = once(injector.watcher, 'unlink');
        fs.unlinkSync(page);
        await removed;
        assert.strictEqual(injector.cache[page], 'v1');

        const restored = once(injector.watcher, 'add');
        fs.writeFileSync(page, 'v2');
        await restored;
        for (let i = 0; i < 40 && injector.cache[page] !== 'v2'; i++) {
            await new Promise((resolve) => setTimeout(resolve, 50));
        }
        assert.strictEqual(injector.cache[page], 'v2');
    });
});
