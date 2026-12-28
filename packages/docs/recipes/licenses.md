# List bundled licenses

Many open source licenses ask you to include their text with your app. Vite can write a file with the licenses of everything it bundles.

## Turn it on

Set `build.license` for each process:

```js
// vitron.config.mjs
const license = { fileName: 'third-party-licenses.md' };

export default {
    port: 9000,
    mainConfig: () => ({ build: { license } }),
    preloadConfig: () => ({ build: { license } }),
    rendererConfig: () => ({ build: { license } }),
};
```

## Check it

Run `npm run build`. You get one file for each process, and all of them are packaged with your app:

```text
.vitron/main/third-party-licenses.md
.vitron/preload/third-party-licenses.md
.vitron/renderer/third-party-licenses.md
```

## What is missing

The files list bundled code only. These are not in them:

- packages in `dependencies` that the main process or preload script loads at runtime
- Electron itself
- Nuxt and Next.js renderers, which have their own builds
