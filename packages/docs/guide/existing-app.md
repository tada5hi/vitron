# Move an existing Electron app

You keep your windows, your page and your electron-builder settings. Vitron takes over the builds, the development server and loading the page.

## 1. Install Vitron

```sh
npm install --save-dev vitron
```

You also need [supported versions](/guide/installation#requirements) of Electron and electron-builder.

## 2. Tell it where your code is

Vitron expects three directories. In each of the first two, the entry file is called `index`, for example `index.ts`.

| Directory | Content |
| --- | --- |
| `src/main` | Main process |
| `src/preload` | Preload script, optional |
| `src/renderer` | Your page, with `index.html` at the top |

Move your files, or keep your layout and name it in the configuration:

```js
// vitron.config.mjs
export default {
    port: 9000,
    mainDirectory: 'electron/main',
    preloadDirectory: 'electron/preload',
    rendererDirectory: 'app',
};
```

The renderer needs a directory of its own. If `index.html` is in your project's root, move the page into a folder. A `vite.config` file for the page moves along with it.

## 3. Load the page with serve()

Most apps choose between a development address and a file:

```ts
if (app.isPackaged) {
    window.loadFile(path.join(__dirname, '../renderer/index.html')); // [!code --]
} else { // [!code --]
    window.loadURL('http://localhost:5173'); // [!code --]
} // [!code --]
```

Replace all of it with one call in an `async` function, and import `serve` at the top of the file:

```ts
import { serve } from 'vitron/main';

await serve(window, {
    directory: path.join(__dirname, '../renderer'),
    port: process.env.PORT,
});
```

The preload script is now at `../preload/index.js`, relative to the built main process:

```ts
new BrowserWindow({
    webPreferences: {
        preload: path.join(__dirname, '../preload/index.js'),
    },
});
```

Your `contextBridge` code keeps working. You can switch to [`provide()` and `inject()`](/guide/preload-bridge) whenever you like.

## 4. Update package.json

```json
{
    "main": ".vitron/main/index.js",
    "scripts": {
        "dev": "vitron dev",
        "build": "vitron build"
    }
}
```

## 5. Package the built files

Vitron writes everything to `.vitron`. electron-builder has to include it:

```yaml
# electron-builder.yml
files:
    - package.json
    - .vitron/**/*
```

If your settings are in another file, name it with `vitron build --config`. Add `.vitron` to your `.gitignore` too.

## Check it

Run `npm run dev` and use your app. Then run `npm run build` and open the packaged app.

::: warning People lose stored data once
A page loaded with `loadFile()` keeps `localStorage`, IndexedDB and cookies under another address than `http://vitron.localhost`. The new version of your app starts without them. If people have important data there, export it in a last version of the old app.
:::
