# Loading the renderer

During development your page comes from a development server. In the packaged app it comes from files. `serve()` handles both, so your main process has one call:

```ts
await serve(window, {
    directory: path.join(__dirname, '../renderer'),
    port: process.env.PORT,
});
```

<ProcessFlow :steps="[
    { name: 'Development', text: 'http://localhost and your port' },
    { name: 'Packaged', text: 'http://vitron.localhost' },
]" />

Vitron replaces `process.env.PORT` with the configured port when it builds the main process.

## A complete main process

This is the main process of the [vanilla example](https://github.com/tada5hi/vitron/tree/master/examples/vanilla). It also closes a window that failed to load and reopens one on macOS:

<<< @/../../examples/vanilla/src/main/index.ts

## A fixed address

Browsers keep cookies, `localStorage` and IndexedDB separately for each origin, and the port is part of the origin. If your app used a random port, it would forget everything on the next launch.

Vitron serves the packaged files on a free local port, but tells Chromium to find them at `http://vitron.localhost`. The address stays the same on every launch, so stored data does too, and any number of apps can run at once. It exists only inside your app, and Chromium treats it as a secure context.

## Rules to follow

- **Import `vitron/main` at the top of your main entry.** Chromium reads the address once, when the app becomes ready.
- **If you set `host-resolver-rules` yourself**, do it before importing `vitron/main`, which adds its rule to yours. Setting it later replaces Vitron's rule.
- **Keep local addresses out of proxies.** This is Chromium's default. A session with the proxy bypass rule `<-loopback>` cannot load the page.

## A second renderer directory

A `directory` other than `.vitron/renderer` gets its own origin, named after its path in the app, such as `http://windows-settings.vitron.localhost`. It has its own storage.

Characters other than letters and digits become `-`. If two directories would end up with the same name, `serve()` rejects the second.

To show another view of the same renderer, you do not need this. See [Open several windows](/recipes/several-windows).
