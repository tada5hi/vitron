# Open several windows

Open a settings window next to your main window. Both load the same renderer, and the preload script tells each page which view to show.

## Give each window a view

Let `createWindow()` take the name of a view and pass it on as an argument:

```ts
// src/main/index.ts
import path from 'node:path';
import process from 'node:process';
import { serve } from 'vitron/main';
import { BrowserWindow, app, ipcMain } from 'electron';

async function createWindow(view: string) {
    const window = new BrowserWindow({
        webPreferences: {
            preload: path.join(`${__dirname}/../preload/index.js`),
            additionalArguments: [`--view=${view}`],
        },
    });

    await serve(window, {
        directory: path.join(`${__dirname}/../renderer/`),
        port: process.env.PORT,
    });
}

app.whenReady().then(() => {
    ipcMain.handle('open-settings', () => createWindow('settings'));

    return createWindow('main');
}).catch(console.error);
```

Keep the scaffold's `window-all-closed` and `activate` handlers and its error handling. They are left out here for brevity.

## Read it in the preload script

```ts
// src/preload/index.ts
import { ipcRenderer } from 'electron';
import { provide } from 'vitron/preload';

const argument = process.argv.find((value) => value.startsWith('--view='));

provide('desktop', {
    view: argument ? argument.slice('--view='.length) : 'main',
    openSettings: (): Promise<void> => ipcRenderer.invoke('open-settings'),
});
```

## Show the view

```ts
// src/renderer/main.ts
import { inject } from 'vitron/renderer';

const desktop = inject<{
    view: string,
    openSettings: () => Promise<void>,
}>('desktop');

const title = document.querySelector('h1');

if (title) {
    title.textContent = desktop.view === 'settings' ? 'Settings' : 'Main window';
    title.addEventListener('click', () => desktop.openSettings());
}
```

## Check it

Run `npm run dev` and click the title. A second window opens with the title "Settings".

Both windows have the same origin, so they share cookies and `localStorage`. This works the same way in the packaged app.
