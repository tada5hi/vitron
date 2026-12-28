# What is Vitron?

Vitron is a command line tool and a small library for building desktop apps with [Vite](https://vite.dev) and [Electron](https://www.electronjs.org).

An Electron app has more to build than a web page. The page is the renderer. Around it are a main process, which opens windows and talks to the operating system, and usually a preload script that connects the two. Vitron develops all three together and hands the result to [electron-builder](https://www.electron.build).

## What it does for you

| Task | Without Vitron | With Vitron |
| --- | --- | --- |
| Change the main process | Rebuild and restart Electron yourself | Electron restarts by itself |
| Develop the page | Connect a development server to your window | `vitron dev` starts both together |
| Load the page in the packaged app | Run a file server and keep its address stable | `serve()` loads it from a fixed address |
| Package the app | Run each build, then the packager | `vitron build` runs them in order |

## Choose your renderer

The page can be plain Vite with any Vite plugin, [Nuxt](/recipes/nuxt) or [Next.js](/recipes/next). A packaged app serves static files. It does not run a framework's server, so Nuxt and Next.js pages are generated at build time.

## When it is a good fit

- You have a web page, or want to build one, and need it as a desktop app.
- Your page uses Vite, Nuxt or Next.js.
- You want one command for development and one for packaging.

It is not the right tool if your page needs a Nuxt or Next.js server at runtime, or if you do not want to use electron-builder. Vitron also has no updater of its own. electron-builder has one that you can add.

## What stays yours

Vitron does not hide Electron. You create your own windows, decide what the page may call, and configure app identity, targets and signing in electron-builder.

::: info Version 3
These pages describe Vitron 3. Coming from an older version? See [From Vitron 2](/guide/migration-v2).
:::

Ready? Continue with the [quick start](/guide/quick-start), or [move an existing Electron app](/guide/existing-app).
