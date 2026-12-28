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

    // Only real Chromium decides whether an origin is trusted and may store cookies.
    expect(await page.evaluate(() => {
        localStorage.setItem('key', 'value');
        document.cookie = 'token=secret; Secure';

        return [localStorage.getItem('key'), document.cookie, typeof crypto.subtle];
    })).toEqual(['value', 'token=secret', 'object']);

    // Exercise forced teardown when an application prevents graceful quit.
    await electron.evaluate(({ app }) => {
        app.on('before-quit', (event) => event.preventDefault());
    });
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
