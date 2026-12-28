# Troubleshooting

## "The key … was not injected by the preload script"

`inject()` found nothing under that key. Check these in order:

1. The key is the same in `provide()` and `inject()`.
2. The window's `webPreferences.preload` points at `../preload/index.js`.
3. The preload script did not fail. An error in it appears in the window's developer tools.

## The preload script cannot find a module

Electron's sandbox stops preload scripts from loading npm packages, and Vitron leaves `dependencies` out of the bundle. Move the package to `devDependencies`, so that it is bundled. Setting `sandbox: false` in `webPreferences` also works, at the cost of that protection.

## The port is already in use

Something else uses the port in your configuration, perhaps an earlier session. Stop it, or choose another port for this run:

```sh
npx vitron dev --port 9001
```

## "The renderer address must be set before the app is ready"

Your main process loaded `vitron/main` too late, for example with a dynamic `import()`. Import it at the top of `src/main/index.ts`.

## Next.js "produced no index.html"

Set `output: 'export'` and `distDir: 'dist'` in the Next.js configuration. See [Next.js renderer](/recipes/next).

## A dependency is missing when packaging

A package in `dependencies` is not installed. Run `npm install`, or remove it if you no longer need it.

## Requests work in development but not in the packaged app

The packaged page has another origin. [Allow it in your backend](/recipes/backend).

## A default import is suddenly different

In the main and preload builds, `import dep from 'some-package'` now gives `exports.default` for external CommonJS packages that set `__esModule`. With Vitron 2 it gave the whole module. See [From Vitron 2](/guide/migration-v2).
