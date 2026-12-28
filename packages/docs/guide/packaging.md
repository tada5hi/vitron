# Packaging

`npm run build` builds the renderer, the main process and the preload script, then runs electron-builder. The result is in `dist/`.

<ProcessFlow :steps="[
    { name: 'Clear', text: 'the last build in .vitron' },
    { name: 'Build', text: 'renderer, main and preload' },
    { name: 'Package', text: 'electron-builder writes dist' },
]" />

## Before you share your app

Replace the scaffold's placeholders:

| File | Setting | Why |
| --- | --- | --- |
| `electron-builder.yml` | `appId` | Identifies your app to the operating system |
| `electron-builder.yml` | `productName` | The name people see |
| `package.json` | `version` | Part of the file name |
| `package.json` | `homepage`, `author` | Linux `.deb` packages need a homepage and an author's email |

Signing, icons, installers and updates are configured in electron-builder too. Its [documentation](https://www.electron.build) covers them.

## What goes into the app

The scaffold packages `package.json`, the `.vitron` directory and your production `dependencies`. It sets `allowMissingDependencies: false`, so a dependency that is not installed fails the build instead of only causing a warning. That setting needs electron-builder 26.16 or newer. Remove it if you use an older version.

## Monorepos

In an npm workspace, Electron may be installed in the root `node_modules`, where electron-builder does not look for its version. Write the configuration in JavaScript and read the version from the installed package:

<<< @/../../examples/vanilla/electron-builder.mjs{js}

Then pass its name to the build:

```sh
vitron build --config electron-builder.mjs
```

For targets and flags, see [Package for each platform](/recipes/packaging).
