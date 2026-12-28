# Call Electron from the page

Ask the main process for something the browser cannot do, and show the answer in your page.

<ProcessFlow :steps="[
    { name: 'Renderer', text: 'calls desktop.ping()' },
    { name: 'Preload', text: 'forwards it to Electron' },
    { name: 'Main', text: 'answers pong' },
]" />

## Handle the request

In the main process, import `ipcMain` and register a handler before you create the window:

```ts
// src/main/index.ts
import { BrowserWindow, app, ipcMain } from 'electron';

app.whenReady().then(() => {
    ipcMain.handle('ping', () => 'pong'); // [!code ++]

    // ...
    return createWindow();
}).catch(console.error);
```

## Provide one function

Replace the preload script's example value with a function for your page:

```ts
// src/preload/index.ts
import { ipcRenderer } from 'electron';
import { provide } from 'vitron/preload';

provide('desktop', {
    ping: (): Promise<string> => ipcRenderer.invoke('ping'),
});
```

Provide only what your page needs, never the whole `ipcRenderer` object.

## Call it from the page

```ts
// src/renderer/main.ts
import { inject } from 'vitron/renderer';

const desktop = inject<{ ping: () => Promise<string> }>('desktop');
const title = document.querySelector('h1');

desktop.ping().then((answer) => {
    if (title) {
        title.textContent = `Electron says ${answer}`;
    }
}).catch(console.error);
```

## Check it

Run `npm run dev`. The window shows "Electron says pong".

If `inject()` throws instead, the page did not get the key. See [Troubleshooting](/guide/troubleshooting).

The [vanilla example](https://github.com/tada5hi/vitron/tree/master/examples/vanilla) is a complete app with this pattern.
