# Next.js renderer

Develop your page with the Next.js App Router and package it as a static export. Vitron supports Next.js 14 and newer.

## Install

```sh
npm install --save-dev next react react-dom @types/react @types/react-dom
```

Vitron finds `next` in your `package.json` and uses it instead of the built-in renderer.

## Replace the renderer

Delete the scaffold's files in `src/renderer`. Then add a Next.js configuration with the two settings Vitron needs:

```js
// src/renderer/next.config.mjs
export default {
    output: 'export',
    distDir: 'dist',
};
```

Add a layout and a page:

<<< @/../../examples/next/src/renderer/app/layout.tsx [src/renderer/app/layout.tsx]

```tsx
// src/renderer/app/page.tsx
export default function Page() {
    return <h1>Next.js in a desktop window</h1>;
}
```

The main process stays the same.

## Check it

Run `npm run dev`. The window shows your heading.

Then run `npm run build`. If it reports that no `index.html` was produced, one of the two settings is missing.

## Good to know

- **There is no Next.js server in the packaged app.** Features that need one, such as Server Actions, do not work with a static export.
- **In a monorepo**, Turbopack may not find `next` when it is installed outside your app. The [Next.js example](https://github.com/tada5hi/vitron/tree/master/examples/next) sets `turbopack.root` for that.
