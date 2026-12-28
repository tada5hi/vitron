# Structure and architecture

`packages/vitron` owns the CLI and public library. `examples/vanilla`, `examples/nuxt` and `examples/next` are private consumers that build real desktop packages. `packages/vitron/assets/templates/` supplies the scaffolded application source.

README visuals live in `packages/vitron/assets/` and ship with the package; both READMEs reference them by relative path. npm resolves those paths through `repository.directory` against the default branch, so keep the files in place.

| Source | Responsibility |
| --- | --- |
| `src/cli/` | `init`, `dev` and `build` commands, defined with citty |
| `src/config/` | Project configuration and framework detection |
| `src/apps/dev.ts` | Own development startup, rebuild reactions and resource cleanup |
| `src/apps/{main,preload,renderer}/` | Per-process Vite configuration, builds and the renderer development adapter |
| `src/utils/log.ts` | Styled CLI messages; keep escape codes out of redirected output |
| `src/core/` | Electron child-process handling and Vite watch hooks |
| `src/exports/main/` | Load a development URL or serve packaged renderer files |
| `src/exports/preload/` | Expose an explicit value through Electron's context bridge |
| `src/exports/renderer/` | Retrieve a value exposed by the preload |

The package publishes the root CLI/library and `vitron/main`, `vitron/preload`, `vitron/renderer` subpaths. Preserve their ESM JavaScript and declaration export targets. Build and release caches must retain all four output directories: `dist`, `main`, `preload` and `renderer`.

`runDevelopmentSession` owns `vitron dev`. It starts the main build, optional preload build, renderer readiness and Electron in order; its state is one abort controller linked to the CLI's signal and a stack of cleanups. SIGINT, SIGTERM, SIGHUP and SIGQUIT cancel startup and the running session, after which the CLI exits explicitly, because a user's Vite plugin may leave handles open. A startup failure or rejected restart/reload aborts with that error. Cleanup runs in reverse order, stops Electron first, attempts every step and rejects with the original failure. Main rebuilds restart running Electron after the previous process closes; preload rebuilds reload a ready renderer; neither reaction runs after an abort. Later compilation errors keep watching. Rolldown reports a throwing plugin `options` hook as an unhandled rejection, which crashes the CLI with exit code 1 instead of reaching `ready`, and it drops `closeWatcher` failures. When a spawned Electron process exits without a stop or restart request, the session ends: exit code 0 resolves it, any other code or a signal rejects it, and cleanup runs as for an abort. A closed window with the app still alive does not end it.

If the CLI crashes, an `exit` handler kills an external renderer with its descendants; nothing can do so after a SIGKILL of the CLI. Framework and custom renderer commands lead their own process group on POSIX, so terminal-generated signals never reach them; the CLI's signal handlers stop them, and stopping one signals its whole group. Readiness only means that something answers on the port with a status other than 502, 503 or 504, so an external renderer is not launched while the port is in use. On Windows, stopping ends the launcher's process tree, which is lost once the launcher has exited. On abort the built-in Vite renderer calls the public `server.close()` synchronously, which removes Vite's SIGTERM callback before it can call `process.exit()`. The CLI registers its signal handlers before the session starts, so the abort lands first.

The Nuxt example's Electron main process has a TypeScript config independent of Nuxt-generated renderer state; its root config references the app, server, shared and node projects Nuxt generates in `src/renderer/.nuxt`. Main/preload builds externalize Electron and Node builtins, including `node:` names, and emit strict CommonJS; the shared config sets `output.strict` because Rolldown omits the directive by default. The renderer build bundles project dependencies, because a browser page cannot resolve bare imports. Renderer builds have their own framework configuration. Every build and development session deletes the three process folders in `buildDirectory`; `clearBuildDirectory` refuses a directory outside the project or one overlapping its source directories. Changes to shared configuration must work with all three examples. `OptionsValidator` mounts every option; an option without a mount never reaches the configuration.

`serve()` uses the supplied port in development. In a packaged app it handles the `http` scheme in the window's session through `protocol.handle` and answers for `vitron.localhost`; it binds no port, so the origin, and with it browser storage, stays the same on every launch. Do not switch to a custom scheme such as `app://`: Chromium keeps no cookies for it. Electron can only hand over a whole scheme, so other `http` requests are passed on with `bypassCustomProtocolHandlers`. Keep hosts deterministic: `vitron.localhost` for `.vitron/renderer`, otherwise the directory's path in the app as a subdomain. Files come from `@routup/assets` on routup; the handler scans the directory at startup and serves only what it found. Vitron adds no path, range or header logic. A response that takes longer than 30 seconds to prepare is answered with 408; streaming its body is not limited.

The vanilla example exposes a narrow `ping()` preload API and registers its main-process handler before loading the renderer. Do not pass the entire `ipcRenderer` object through the bridge. Example product names must be plain desktop names, independent of scoped npm names, so macOS helper lookup resolves correctly.
