# The development session

`vitron dev` runs your renderer, both watch builds and Electron as one session. This page explains how it starts, reacts and ends.

## Start

1. The main process is built, then the preload script if you have one.
2. The renderer starts, and Vitron waits until it answers.
3. Electron opens.

The first main and preload builds must succeed. If one has an error, the command ends. Later errors are shown, and Vitron keeps watching for your fix.

Nuxt, Next.js and custom renderers have 60 seconds to answer at `/`. Any status except 502, 503 and 504 counts as ready.

## End

Quit the app and the session ends with it: Vitron stops the renderer and exits with code 0. If Electron crashes or is killed, the exit code is nonzero. `Ctrl+C` in the terminal stops everything too.

- **Closing the window is not always quitting.** On macOS the scaffolded app stays open without a window, and so does the session.
- **`app.relaunch()` ends the session**, because Vitron sees the process exit.

## Failing Vite plugins

Two failures look different from the rest:

- A plugin whose `options` hook throws ends the command with a stack trace, without the usual cleanup.
- An error in a plugin's `closeWatcher` hook is not reported.
