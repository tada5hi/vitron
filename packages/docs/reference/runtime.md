# Runtime helpers

Vitron has one import path for each process. All of them are ES modules with TypeScript declarations.

| Import | Use it in | Exports |
| --- | --- | --- |
| `vitron/main` | Main process | `serve`, `ServeOptions` |
| `vitron/preload` | Preload script | `provide` |
| `vitron/renderer` | Page | `inject` |

The package root, `vitron`, is the command line and has no helpers.

## serve

```ts
function serve(window: BrowserWindow, options: ServeOptions): Promise<void>;
```

Loads your renderer into a window: from the development server while you develop, and from the packaged files afterwards. See [Loading the renderer](/guide/loading-the-renderer).

| Option | Default | Purpose |
| --- | --- | --- |
| `port` | `9000` | Port of the development server. Ignored in a packaged app |
| `directory` | `.vitron/renderer` in the app | Directory of the packaged files. Ignored in development |

It rejects if the window fails to load, so handle the error and close the window.

::: warning
Import `vitron/main` at the top of your main entry. In a packaged app, `serve()` rejects if the import runs after the app is ready.
:::

## provide

```ts
function provide(key: string, value: unknown): void;
```

Makes a value available to the page under a key. With context isolation, Electron's default, it uses the context bridge. Without it, the value is assigned to `window`.

## inject

```ts
function inject<T = any>(key: string): T;
```

Returns the value the preload script provided under that key, and throws if there is none.

The type argument describes what you expect. It is not checked at runtime.
