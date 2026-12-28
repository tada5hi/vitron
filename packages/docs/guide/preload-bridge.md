# The preload bridge

Your page cannot use Electron directly. The preload script hands it exactly what it needs: `provide()` on one side, `inject()` on the other, with the same key.

```ts
// src/preload/index.ts
import { provide } from 'vitron/preload';

provide('greeting', 'Hello from preload');
```

```ts
// src/renderer/main.ts
import { inject } from 'vitron/renderer';

const greeting = inject<string>('greeting');
```

`inject()` throws if nothing was provided under that key. Its type argument tells TypeScript what to expect and is not checked at runtime.

## Provide functions, not Electron

Give the page an API made for your app:

```ts
import { ipcRenderer } from 'electron';
import { provide } from 'vitron/preload';

provide('desktop', {
    ping: (): Promise<string> => ipcRenderer.invoke('ping'),
});
```

::: danger
Do not provide `ipcRenderer` itself. Any script in your page could then send any message to your main process.
:::

[Call Electron from the page](/recipes/call-electron) follows this call through all three processes.

## Point the window at the script

The scaffold already does this:

```ts
new BrowserWindow({
    webPreferences: {
        preload: path.join(`${__dirname}/../preload/index.js`),
    },
});
```
