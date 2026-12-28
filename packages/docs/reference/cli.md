# CLI

Vitron has three commands. The scaffold runs `dev` and `build` through npm scripts:

```json
{
    "scripts": {
        "dev": "vitron dev",
        "build": "vitron build"
    }
}
```

All commands accept `--root` (`-r`), the path to your project. It defaults to the current directory.

## vitron init

Creates the files of a new app: `src/main`, `src/preload`, `src/renderer`, `package.json`, `vitron.config.mjs`, `electron-builder.yml` and `.gitignore`.

```sh
npx vitron@latest init
```

Files you already have are kept, including a `vitron.config.*` file with any extension.

## vitron dev

Starts the renderer and Electron, and watches the main and preload sources.

```sh
npx vitron dev --port 9000
```

| Option | Default | Purpose |
| --- | --- | --- |
| `--port`, `-p` | [`port`](/reference/configuration#port) from the configuration | Port of the renderer's development server, from 1 to 65535 |

The command ends when you quit the app: with exit code 0 after a normal quit, and nonzero if Electron crashes or is killed. See [The development session](/guide/development-session).

## vitron build

Builds the renderer, the main process and the optional preload script, then runs electron-builder.

```sh
npx vitron build --flags mac,x64
```

| Option | Default | Purpose |
| --- | --- | --- |
| `--config`, `-c` | `electron-builder.yml` | Name of the electron-builder configuration file |
| `--flags`, `-f` | None | Platforms and architectures, separated by commas |

The flags are `all`, `mac`, `win`, `linux`, `ia32`, `x64`, `armv7l` and `arm64`. Each one is passed to electron-builder with a leading `--`, so `--flags mac,x64` becomes `--mac --x64`. That also works for its other switches: `--flags dir` packages the app without an installer.

The command fails if a build or electron-builder fails.
