import { cp } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { expect, replaceSource, test } from '../../../../test/e2e/fixtures';

test.use({ exampleName: 'vanilla' });

test('develops a real Electron renderer and applies source updates', async ({ example }) => {
    let page = await example.startDev();

    await expect(page.locator('#app')).toHaveText('Vitron is running. IPC response: pong');
    await replaceSource(example.root, 'src/renderer/main.ts', 'Vitron is running.', 'Renderer updated.');
    await expect(page.locator('#app')).toHaveText('Renderer updated. IPC response: pong');

    await replaceSource(example.root, 'src/preload/index.ts', "ipcRenderer.invoke('ping')", "ipcRenderer.invoke('ping').then((value) => `preload: ${value}`)");
    await expect(page.locator('#app')).toHaveText('Renderer updated. IPC response: preload: pong');

    const browser = page.context().browser()!;

    await replaceSource(example.root, 'src/main/index.ts', "() => 'pong'", "() => 'main updated'");
    await expect.poll(() => browser.isConnected()).toBe(false);
    page = await example.connect();
    await expect(page.locator('#app')).toHaveText('Renderer updated. IPC response: preload: main updated');
    await example.stopDev();
});

test('ends development when the app quits', async ({ example }) => {
    const page = await example.startDev();

    await expect(page.locator('#app')).toHaveText('Vitron is running. IPC response: pong');
    await example.quitElectron();
});

test('runs an unpacked production app without a development server', async ({ example }) => {
    const { electron, page } = await example.startBuilt();

    expect(await electron.evaluate(({ app }) => app.isPackaged)).toBe(true);
    await expect(page).toHaveURL(/^http:\/\/vitron\.localhost\//);
    await expect(page.locator('#app')).toHaveText('Vitron is running. IPC response: pong');

    expect(await page.evaluate(async () => (await fetch('/missing-renderer-file')).status)).toBe(404);

    expect(await page.evaluate(() => typeof crypto.subtle)).toBe('object');

    // Exercise forced teardown when an application prevents graceful quit.
    await electron.evaluate(({ app }) => {
        app.on('before-quit', (event) => event.preventDefault());
    });
});

test('keeps browser storage when a production app is launched again', async ({ example }) => {
    const first = await example.startBuilt();

    await first.page.evaluate(async () => {
        localStorage.setItem('key', 'value');
        document.cookie = 'token=secret; Secure; Max-Age=3600';
        await new Promise((resolve, reject) => {
            const request = indexedDB.open('database', 1);

            request.onupgradeneeded = () => request.result.createObjectStore('store');
            request.onerror = reject;
            request.onsuccess = () => {
                const transaction = request.result.transaction('store', 'readwrite');

                transaction.objectStore('store').put('value', 'key');
                transaction.oncomplete = resolve;
                transaction.onerror = reject;
            };
        });
    });
    // Chromium writes cookies to disk with a delay.
    await first.electron.evaluate(({ session }) => session.defaultSession.cookies.flushStore());

    const { page } = await example.relaunchBuilt();

    expect(await page.evaluate(async () => [
        localStorage.getItem('key'),
        document.cookie,
        await new Promise((resolve, reject) => {
            const request = indexedDB.open('database', 1);

            // Without the first launch's data the store is missing.
            request.onupgradeneeded = () => resolve(undefined);
            request.onerror = reject;
            request.onsuccess = () => {
                const record = request.result.transaction('store').objectStore('store').get('key');

                record.onsuccess = () => resolve(record.result);
                record.onerror = reject;
            };
        }),
    ])).toEqual(['value', 'token=secret', 'value']);
});

test('fails packaging when a production dependency is not installed', async ({ example }) => {
    await replaceSource(example.root, 'package.json', '"devDependencies": {', '"dependencies": { "react": "*", "vitron-missing-dependency": "1.0.0" },\n    "devDependencies": {');

    // Only npm's collector merely warns, and electron-builder uses it once the project has an installed dependency of its own.
    await cp(path.dirname(createRequire(__filename).resolve('react/package.json')), path.join(example.root, 'node_modules/react'), { recursive: true });

    const { code, output } = await example.build();

    expect(code, output).toBe(1);
    expect(output).toContain('vitron-missing-dependency');
    expect(output).toContain('allowMissingDependencies');
});
