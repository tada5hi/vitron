# Recipes

Each recipe solves one task and ends with a way to check that it worked. They start from the app that `npx vitron@latest init` creates, so if you do not have one yet, begin with the [quick start](/guide/quick-start).

## Connect your app

- [Call Electron from the page](/recipes/call-electron): ask the main process for something the browser cannot do.
- [Open several windows](/recipes/several-windows): one renderer with a different view in each window.
- [Talk to a backend](/recipes/backend): allow requests from an app that has no public address.

## Choose a renderer

- [Add Vue or React](/recipes/vue-react): use Vite plugins in the built-in renderer.
- [Nuxt renderer](/recipes/nuxt): develop with Nuxt and package its static pages.
- [Next.js renderer](/recipes/next): use the App Router with a static export.

## Ship it

- [Package for each platform](/recipes/packaging): app identity, targets and flags.
- [Test your app](/recipes/testing): start the packaged app with Playwright.
- [Build on GitHub Actions](/recipes/ci): get files for Windows, macOS and Linux.
- [List bundled licenses](/recipes/licenses): create a license file for each process.
