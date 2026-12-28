# Quick start

Create an app and open it:

```sh
mkdir my-desktop-app
cd my-desktop-app
npx vitron@latest init
npm install
npm run dev
```

An Electron window opens with your page.

## Change something

Keep `npm run dev` running and open `src/renderer/main.ts`. Change the title and save:

```ts
title.textContent = 'My first desktop app';
```

The window updates. Now open `src/main/index.ts`, change the window's `width` and save. This time Electron restarts, because the main process changed.

## What you have

```text
src/
├── main/index.ts       Creates windows and handles desktop operations
├── preload/index.ts    Passes your functions and values to the page
└── renderer/
    ├── index.html      The page in the window
    ├── main.ts         Your UI code
    └── style.css
vitron.config.mjs       Vitron settings
electron-builder.yml    App identity and packaging
```

## Package it

```sh
npm run build
```

The packaged app is in `dist/`. Before you give it to anyone, set your name, homepage and app ID as described in [Packaging](/guide/packaging).

## Next steps

- [The three processes](/guide/processes) explains which code goes where.
- [Call Electron from the page](/recipes/call-electron) connects your UI to the desktop.
- [Add Vue or React](/recipes/vue-react) brings in the framework you know.
