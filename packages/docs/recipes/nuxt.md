# Nuxt renderer

Develop your page with Nuxt and package it as static files.

## Install

```sh
npm install --save-dev nuxt
```

Vitron finds `nuxt` in your `package.json` and uses it instead of the built-in renderer.

## Replace the renderer

Delete the scaffold's files in `src/renderer` and add two:

<<< @/../../examples/nuxt/src/renderer/nuxt.config.ts

```vue
<!-- src/renderer/app.vue -->
<template>
    <h1>Nuxt in a desktop window</h1>
</template>
```

The main process stays the same. `serve()` loads a Nuxt page like any other.

## Check it

Run `npm run dev`. The window shows your heading, and changes to `app.vue` appear when you save.

Then run `npm run build`. Vitron generates the static pages and packages them.

## Good to know

- **There is no Nuxt server in the packaged app.** Server routes and server rendering at runtime do not work there. Use [a backend](/recipes/backend) or [the main process](/recipes/call-electron) instead.
- **Vite settings go into `nuxt.config.ts`.** `rendererConfig` has no effect.

The [Nuxt example](https://github.com/tada5hi/vitron/tree/master/examples/nuxt) is a complete app.
