# The three processes

Code in an Electron app runs in three places. Vitron gives each one a directory and its own Vite build.

<ProcessFlow :steps="[
    { name: 'Main', text: 'src/main opens windows and uses the operating system' },
    { name: 'Preload', text: 'src/preload decides what the page may call' },
    { name: 'Renderer', text: 'src/renderer is your web page' },
]" />

## Main

The main process starts first and lives as long as your app. It creates windows, opens dialogs, reads files and answers requests from the page. It has full access to Node.js and Electron.

Vitron builds it as CommonJS, so `__dirname` works and top-level `await` does not.

## Preload

The preload script runs in the window before your page does. It can use a few Electron modules and passes selected functions to the page with `provide()`. It is optional: without a `src/preload` directory, Vitron skips it.

Electron runs preload scripts in a sandbox by default, where they cannot load npm packages. List packages your preload script imports under `devDependencies`, so that Vitron bundles them.

## Renderer

The renderer is a web page in a Chromium window. It has no direct access to Node.js or Electron, and reads what the preload script provided with `inject()`.

Vitron bundles every package the page imports.

## What gets bundled

| Process | `dependencies` and `peerDependencies` | `devDependencies` |
| --- | --- | --- |
| Main, preload | Loaded at runtime from `node_modules` | Bundled |
| Renderer | Bundled | Bundled |

Electron and Node.js modules are never bundled.

## Saving a file

| You change | What happens |
| --- | --- |
| Renderer | Vite updates the open page |
| Preload | The window reloads |
| Main | Electron restarts |
