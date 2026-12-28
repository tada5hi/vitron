# Test your app

Start the packaged app from a test and check what its window shows. [Playwright](https://playwright.dev) can control Electron directly, so you do not need to download a browser for it.

## Install

```sh
npm install --save-dev @playwright/test
```

Add two scripts to `package.json`:

```json
{
    "scripts": {
        "pretest": "vitron build --flags dir",
        "test": "playwright test"
    }
}
```

`dir` packages the app without creating an installer, which is faster. npm runs `pretest` before every `test`, so you always test the current code.

## Find the app

electron-builder uses a different path on each platform. `Vitron App` is the `productName` in `electron-builder.yml`, and `vitron-app` the `name` in `package.json`:

```ts
// test/app.ts
import process from 'node:process';

const paths: Record<string, string> = {
    darwin: `dist/mac${process.arch === 'arm64' ? '-arm64' : ''}/Vitron App.app/Contents/MacOS/Vitron App`,
    linux: `dist/linux${process.arch === 'arm64' ? '-arm64' : ''}-unpacked/vitron-app`,
    win32: `dist/win${process.arch === 'arm64' ? '-arm64' : ''}-unpacked/Vitron App.exe`,
};

export const executablePath = paths[process.platform];
```

## Write a test

```ts
// test/app.spec.ts
import { _electron, expect, test } from '@playwright/test';
import { executablePath } from './app';

test('shows the start page', async () => {
    const app = await _electron.launch({ executablePath });

    try {
        const window = await app.firstWindow();

        await expect(window.locator('h1')).toHaveText('Welcome to Vitron');
    } finally {
        await app.close();
    }
});
```

`window` is a normal Playwright page: click, type and take screenshots as you would on a website.

## Look into the main process

`app.evaluate()` runs a function in the main process and gives it Electron's modules:

```ts
const version = await app.evaluate(({ app: electron }) => electron.getVersion());
```

## Check it

Run `npm test`. The app opens for a moment, and Playwright reports one passed test. Then change the title in `src/renderer/main.ts` and run it again: the test fails.

::: info
We ran this recipe on macOS. On a Linux machine without a display, such as a CI server, start it with `xvfb-run --auto-servernum npm test`.
:::
