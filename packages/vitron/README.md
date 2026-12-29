<p align="center"><img src="assets/logo.svg" width="144" height="144" alt="Vitron: a cat leaning over a desktop window"></p>
<h1 align="center">Vitron</h1>
<p align="center"><strong>This is a library to build beautiful (win, linux, mac) desktop apps for modern web projects with vite and electron.</strong></p>
<p align="center">One CLI for renderer development, Electron watch builds and desktop packaging.</p>
<p align="center">
  <a href="https://www.npmjs.com/package/vitron"><img src="https://img.shields.io/npm/v/vitron" alt="vitron npm version"></a>
  <a href="https://github.com/tada5hi/vitron/actions/workflows/main.yml"><img src="https://github.com/tada5hi/vitron/actions/workflows/main.yml/badge.svg" alt="Continuous integration"></a>
  <a href="https://github.com/tada5hi/vitron/blob/master/LICENSE"><img src="https://img.shields.io/github/license/tada5hi/vitron" alt="MIT license"></a>
</p>
<p align="center"><a href="https://vitron.tada5hi.net">Documentation</a> · <a href="#why-vitron">Why Vitron?</a> · <a href="#installation">Installation</a> · <a href="#usage">Usage</a> · <a href="#utilities">Runtime helpers</a> · <a href="#configuration">Configuration</a></p>

---

## Why Vitron?

Keep the three Electron application processes in one development workflow while choosing your own renderer.

| Concern | Without Vitron | With Vitron |
| --- | --- | --- |
| Main-process editing | Rebuild and restart Electron manually | The main watch build restarts Electron |
| Renderer changes | Manage the renderer process separately | `vitron dev` starts and stops the renderer with Electron |
| Renderer URLs | Branch between development and packaged loading yourself | `serve()` handles the two loading paths |
| Desktop output | Coordinate builds and electron-builder | `vitron build` builds all three parts, then invokes the packager |

<p align="center"><img src="assets/renderer-flow.svg" width="960" alt="The Electron main process calls serve. In development it loads localhost at the supplied port; packaged apps serve renderer files from the private address vitron.localhost, whichever port is free. Both paths load the BrowserWindow."></p>

Development uses the configured port, which the scaffold sets to `9000`. Packaged loading uses the address `http://vitron.localhost`, which exists only inside your app. Vitron serves the renderer directory on a free loopback port and tells Chromium to find the address there. The port may change on every launch, but it is not part of the address, so any number of apps can run at once, and cookies, `localStorage` and IndexedDB persist if the window's session does, as the default session and `persist:` partitions do. Chromium treats the address as a secure context.

## Features

- **Renderer hot module replacement.** The Vite renderer development server provides HMR; framework renderers use their own development server.
- **Main-process watch builds.** Rebuilding the running main process restarts Electron.
- **Session ends with Electron.** Quitting the app ends `vitron dev` and stops the renderer; the command exits 0 after a normal quit and nonzero if Electron crashes or is killed. `app.relaunch()` also ends the session, because Vitron sees the process exit.
- **Preload watch builds.** Preload changes reload the running renderer.
- **Desktop packaging.** Production builds feed the renderer, main and optional preload outputs to electron-builder.

## Installation

```sh
npm install vitron
npm install --save-dev electron electron-builder
```

The published Node.js requirement is `>=24.15.0`. Peer requirements are Electron `>=35.x` and electron-builder `>=22.x`; your selected versions can impose additional Node requirements. Vitron and its runtime helpers publish ES modules with matching TypeScript declarations. CommonJS package exports are no longer provided.

## Setup

Inside a new project directory:

```sh
npx vitron init
npm install
```

`init` creates missing scaffold files and keeps readable existing files. The scaffold includes `src/main`, `src/preload`, `src/renderer`, `package.json`, `vitron.config.mjs`, `electron-builder.yml` and `.gitignore`. An existing `vitron.config.*` file is kept, whatever its extension.

Replace the placeholder `homepage` and `author` in `package.json` before distributing your app. Linux `.deb` packages require a homepage and an author email.

Keep your main, preload and renderer responsibilities separate. The [vanilla example](https://github.com/tada5hi/vitron/tree/master/examples/vanilla) shows a complete lifecycle and a narrow IPC bridge; the [Nuxt](https://github.com/tada5hi/vitron/tree/master/examples/nuxt) and [Next.js](https://github.com/tada5hi/vitron/tree/master/examples/next) examples supply a framework renderer.

### Frameworks

Place framework source under `rendererDirectory` and declare the framework in your project package manifest. Vitron detects `nuxt` and `next` from dependencies, dev dependencies or peer dependencies; Nuxt takes precedence when both are present. You can also configure `framework`, the renderer commands and output directory explicitly.

The built-in Nuxt paths use `nuxi` for Nuxt 3 and newer and `nuxt` for earlier releases. The [Nuxt example](https://github.com/tada5hi/vitron/tree/master/examples/nuxt) shows the renderer layout and configuration. Packaged rendering needs static output; Vitron does not run a framework SSR server inside the desktop app.

Vitron supports Next.js 14 and newer. Its built-in build path runs `next build`, so the Next config must enable static export with `output: 'export'` and set `distDir: 'dist'` (matching `rendererBuildDirectory`) in the renderer directory. Vitron does not read or rewrite the Next config, and the build fails if no `index.html` is produced.

## Usage

The scaffold supplies these scripts:

```json
{
  "scripts": {
    "dev": "vitron dev",
    "build": "vitron build"
  }
}
```

Run `npm run dev` during development and `npm run build` for desktop output. The build runs the renderer, main and optional preload builds, then electron-builder; a packager failure rejects the build.

| Command option | Applies to | Default | Purpose |
| --- | --- | --- | --- |
| `--root`, `-r` | `init`, `dev`, `build` | Current directory | Project root |
| `--port`, `-p` | `dev` | Configured port | Renderer development port, an integer from 1 to 65535 |
| `--config`, `-c` | `build` | `electron-builder.yml` | electron-builder configuration filename |
| `--flags`, `-f` | `build` | None | Comma-separated packager flags, e.g. `mac,x64`: `all`, `mac`, `win`, `linux`, `ia32`, `x64`, `armv7l`, `arm64` |

## Utilities

### Main

Call `serve()` after Electron is ready, using your `BrowserWindow`. Handle its rejection and destroy an unsuccessful window, as in the complete examples.

```ts
import path from 'node:path';
import type { BrowserWindow } from 'electron';
import { serve } from 'vitron/main';

export async function loadRenderer(window: BrowserWindow) {
    await serve(window, {
        directory: path.join(__dirname, '../renderer'),
        port: process.env.PORT,
    });
}
```

Vitron builds the main process as CommonJS. The directory above is relative to the compiled main entry. `directory` chooses the packaged files; `port` is used only in development. `serve()` rejects when the window fails to load.

### Preload

`provide()` can expose a plain value under a key:

```ts
import { provide } from 'vitron/preload';

provide('greeting', 'Hello from preload');
```

For communication with the main process, expose a small application API rather than Electron's entire IPC object:

```ts
import { ipcRenderer } from 'electron';
import { provide } from 'vitron/preload';

provide('desktop', {
    ping: (): Promise<string> => ipcRenderer.invoke('ping'),
});
```

Your main process must register the matching `ipcMain.handle('ping', ...)` handler before loading the renderer. `provide()` uses Electron's context bridge when context isolation is enabled and assigns the value to `window` otherwise.

### Renderer

Read a plain value exposed by the preload using the same key:

```ts
import { inject } from 'vitron/renderer';

const greeting = inject<string>('greeting');

document.body.textContent = greeting;
```

The same helper retrieves your application API:

```ts
import { inject } from 'vitron/renderer';

const desktop = inject<{ ping: () => Promise<string> }>('desktop');

desktop.ping().then((message) => {
    document.body.textContent = message;
});
```

`inject()` returns the exposed value and throws when its key is missing. Its generic is a TypeScript assertion of your API contract, not runtime validation.

| Export | Kind | Purpose |
| --- | --- | --- |
| `serve` from `vitron/main` | Function | Load a development URL or serve packaged renderer files; returns `Promise<void>` |
| `ServeOptions` from `vitron/main` | Type | Optional `directory` and development `port` |
| `provide` from `vitron/preload` | Function | Expose a value under an application-defined key |
| `inject` from `vitron/renderer` | Generic function | Retrieve the exposed value or throw when absent |

The package root is the command-line entry; use the subpaths above for runtime helpers.

## Configuration

Vitron loads `vitron.config.{ts,cts,mts,cjs,mjs,js,json}` files through locter. TypeScript files may use any TypeScript syntax, including enums. Several files are merged; when two set the same option, the alphabetically first file name wins. A CommonJS configuration can change the source layout:

```js
module.exports = {
    mainDirectory: 'src/main',
    preloadDirectory: 'src/preload',
    rendererDirectory: 'src/renderer',
};
```

| Option | Default | Purpose |
| --- | --- | --- |
| `port` | A free port: `PORT` if available, else from `3000` | Renderer development port, an integer from 1 to 65535. The scaffold sets `9000`. `vitron dev` fails if a port you set is in use |
| `rootPath` | Current directory | Base path for application files |
| `buildDirectory` | `.vitron` | Generated application files. Every `vitron dev` and `vitron build` clears its `main`, `preload` and `renderer` folders. Must be inside the project and apart from its source directories |
| `mainDirectory` | `src/main` | Main entry directory |
| `preloadDirectory` | `src/preload` | Optional preload entry directory |
| `rendererDirectory` | `src/renderer` | Renderer source directory |
| `rendererBuildDirectory` | `dist` | Framework renderer output copied into the application build |
| `mainConfig`, `preloadConfig`, `rendererConfig` | Unset | Functions [extending or replacing](#customize-vite) the respective Vite configuration |
| `rendererBuildCommand`, `rendererDevCommand` | Unset | Functions producing custom renderer commands |
| `framework` | Detected from project dependencies | Framework package information or package name |

Vitron stops with one error listing every invalid option.

### Customize Vite

`mainConfig`, `preloadConfig` and `rendererConfig` receive the Vite configuration Vitron generated for that process.

- **Extend it** by returning an object. Returned values win over generated ones, nested objects are merged and arrays are concatenated.
- **Replace parts of it** by assigning to the received object and returning nothing.

```js
import vue from '@vitejs/plugin-vue';

export default {
    // Extend: adds a plugin and keeps everything else.
    rendererConfig: () => ({ plugins: [vue()] }),

    // Replace: bundles lodash instead of leaving it external like other dependencies.
    mainConfig: (config) => {
        const { rolldownOptions } = config.build;

        rolldownOptions.external = rolldownOptions.external.filter((name) => name !== 'lodash');
    },
};
```

`rendererConfig` applies to the built-in Vite renderer. Nuxt and Next.js read their own configuration files.

In development the built-in renderer forwards browser console warnings, errors and unhandled failures to the terminal. Set `server.forwardConsole` to `false` in `rendererConfig` or the renderer's Vite config to turn that off.

### License inventory

Vite can list the licenses of bundled dependencies. Set `build.license` for each process you want covered:

```js
const license = { fileName: 'third-party-licenses.md' };

export default {
    mainConfig: () => ({ build: { license } }),
    preloadConfig: () => ({ build: { license } }),
    rendererConfig: () => ({ build: { license } }),
};
```

The files land next to each build output, such as `.vitron/renderer/third-party-licenses.md`, and the scaffold's `files` filter packages them. They cover bundled code only: dependencies that stay external, Electron itself and Nuxt or Next.js renderers are not listed.

## Notes

- **Static desktop renderer.** Packaged loading serves files; it does not start a framework SSR server.
- **Packaged pages have the origin `http://vitron.localhost` by default.** Allow it in the CORS settings of a backend your page calls. A `directory` other than `.vitron/renderer` gets an origin named after its path in the app, for example `http://windows-settings.vitron.localhost`, with storage of its own. Characters other than letters and digits become `-`, so `a/b` and `a-b` would share an origin and its storage: `serve()` rejects the second one. Apps built with Vitron 2 used `http://127.0.0.1`, so cookies they saved are not carried over to version 3.
- **Import `vitron/main` at the top of your main entry.** Chromium reads the address rule once, when the app gets ready. `serve()` rejects in a packaged app if the import came later.
- **Setting `host-resolver-rules` yourself replaces Vitron's rule.** Set the switch before importing `vitron/main`, which adds to it, or include its current value.
- **Keep loopback addresses out of a proxy.** Chromium bypasses proxies for them by default. A session with the proxy bypass rule `<-loopback>` cannot load the renderer.
- **Other programs on the computer can read the renderer files.** The server listens on `127.0.0.1` only and serves nothing else, so keep secrets out of the renderer. Mac App Store builds need the `com.apple.security.network.server` entitlement.
- **Renderer dependencies are bundled.** The built-in Vite renderer bundles the project dependencies it imports; only Electron's own modules stay external. Main and preload builds keep `dependencies` and `peerDependencies` external.
- **External renderers have 60 seconds to answer.** `vitron dev` waits until a Nuxt, Next.js or custom renderer answers at `/`. Any status except 502, 503 and 504 counts as ready.
- **The first main or preload build must succeed.** An error in it ends `vitron dev`; later errors keep it watching.
- **Framework versions matter.** Nuxt and Next are detected from the project's package manifest. Next.js 14 and newer are supported through static export (`output: 'export'`, `distDir: 'dist'`); older versions are rejected before the dev server or build starts, unless you set custom renderer commands.
- **The scaffolded preload is sandboxed.** Electron's default sandbox stops preload scripts from requiring npm packages, and Vitron leaves everything in `dependencies` out of the bundle. List packages your preload imports under `devDependencies` so they are bundled, or set `sandbox: false` in `webPreferences`.
- **Packaging stays yours.** Configure application identity, targets and signing in electron-builder. The repository examples derive `electronVersion` from the installed Electron package so hoisted workspaces package the correct runtime.
- **Missing dependencies fail packaging.** The scaffold sets `allowMissingDependencies: false`, so electron-builder rejects a production dependency that is not installed instead of only warning. The option needs electron-builder 26.16 or newer; remove it from `electron-builder.yml` for older versions.
- **Process boundaries stay explicit.** Expose application-specific preload functions and register their main-process handlers before window loading.
- **Config hooks receive Vite 8 options.** `mainConfig`, `preloadConfig` and `rendererConfig` see Vitron's bundler settings under `build.rolldownOptions`, and must return theirs there. A `build.rollupOptions` value from a hook is ignored, so an `external` set that way gets bundled.
- **Keep custom renderer commands in the foreground on Windows.** If a `rendererDevCommand` starts a background process and then exits, stopping `vitron dev` leaves that process running and its port in use.
- **Default imports of `__esModule` packages changed.** In main and preload builds, `import dep from 'cjs-dep'` of an external CommonJS package that sets `__esModule` now gives `exports.default`; with Vite 7 it was the whole module object. Nothing warns about this.
- **Two plugin failures behave differently in `vitron dev`.** A plugin `options` hook that throws ends the CLI with exit code 1 and a stack trace, without normal session cleanup. An error thrown from a `closeWatcher` hook is not reported.

## License

Made with 💚

Published under the [MIT License](https://github.com/tada5hi/vitron/blob/master/LICENSE).
