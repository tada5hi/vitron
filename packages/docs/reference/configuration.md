# Configuration

Vitron reads `vitron.config.*` from your project directory. The extension can be `ts`, `cts`, `mts`, `cjs`, `mjs`, `js` or `json`.

```js
// vitron.config.mjs
export default {
    port: 9000,
};
```

TypeScript files may use any TypeScript syntax, including enums and parameter properties. Type errors are not checked.

If your project has several of these files, Vitron merges them. When two set the same option, the file whose name comes first alphabetically wins, so `vitron.config.cjs` beats `vitron.config.json`.

Every option is optional. If any are invalid, Vitron stops with one error that lists them all.

## Development

### port

- Type: `number`
- Default: a free port. `PORT` from the environment if available, otherwise from `3000` up

Port of the renderer's development server, an integer from 1 to 65535. The scaffold sets `9000`. If you set a port that is in use, `vitron dev` fails instead of choosing another one.

## Directories

Paths are relative to `rootPath`.

| Option | Default | Purpose |
| --- | --- | --- |
| `rootPath` | Current directory | Base path of your application |
| `mainDirectory` | `src/main` | Main process entry |
| `preloadDirectory` | `src/preload` | Preload entry, optional |
| `rendererDirectory` | `src/renderer` | Renderer sources |
| `buildDirectory` | `.vitron` | Generated application files |
| `rendererBuildDirectory` | `dist` | Where Nuxt, Next.js or a custom command writes its output, which Vitron moves into the application build |

::: warning
Every `vitron dev` and `vitron build` clears the `main`, `preload` and `renderer` folders in `buildDirectory`. It must be inside your project and must not overlap your source directories.
:::

## Vite

### mainConfig, preloadConfig, rendererConfig

- Type: `(config: UserConfig) => UserConfig | void`

Extend or replace the Vite configuration Vitron generated for a process. See [Customize Vite](/guide/customize-vite).

`rendererConfig` applies to the built-in Vite renderer only. Nuxt and Next.js read their own configuration files.

## Framework

### framework

- Type: `string | { name: string, version: string }`
- Default: detected from the dependencies in your `package.json`

Either `nuxt` or `next`. If your project depends on both, Nuxt wins. A name alone, such as `'nuxt'`, takes the version from the installed package.

### rendererDevCommand, rendererBuildCommand

- Type: `(options: Options) => string`

Return a command that starts or builds the renderer, for tools Vitron does not know. The command runs in a shell in your project directory.

```js
export default {
    port: 9000,
    rendererDevCommand: ({ port }) => `my-tool dev src/renderer --port ${port}`,
    rendererBuildCommand: () => 'my-tool build src/renderer',
};
```

The development command has 60 seconds to answer at `/` on the configured port. On Windows, keep it in the foreground: if it starts a background process and exits, stopping `vitron dev` leaves that process running.
