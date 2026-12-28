# Installation

## Requirements

- Node.js 24.15 or newer
- Electron 35 or newer
- electron-builder 22 or newer

The versions of Electron and electron-builder you choose may need more. The scaffold's packaging settings need electron-builder 26.16 or newer.

## New app

```sh
mkdir my-desktop-app
cd my-desktop-app
npx vitron@latest init
npm install
```

The [quick start](/guide/quick-start) explains what you get.

## Existing project

Already have an Electron app? Follow [Move an existing Electron app](/guide/existing-app) instead.

Install Vitron with its two companions:

```sh
npm install --save-dev vitron electron electron-builder
```

Then run `npx vitron init` in the project. It adds the files that are missing and keeps those you have. If you already have a `package.json`, add this to it yourself:

```json
{
    "main": ".vitron/main/index.js",
    "scripts": {
        "dev": "vitron dev",
        "build": "vitron build"
    }
}
```

`main` tells Electron where to find the built main process.

::: tip Why a dev dependency?
Vitron leaves everything in `dependencies` out of the main and preload bundles. A sandboxed preload script cannot load packages at runtime, so what it imports has to be bundled, `vitron/preload` included.
:::
