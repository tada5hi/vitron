# Package for each platform

Turn your app into a file people can install.

## Name your app

Replace the scaffold's placeholders. In `electron-builder.yml`:

```yaml
appId: com.your-company.your-app
productName: Your App
```

And in `package.json`:

```json
{
    "version": "1.0.0",
    "homepage": "https://your-app.example",
    "author": {
        "name": "Your Name",
        "email": "you@your-app.example"
    }
}
```

## Choose the formats

The scaffold creates one format for each platform:

| Platform | Setting | Result |
| --- | --- | --- |
| Windows | `win.target: nsis` | Installer |
| macOS | `mac.target: dmg` | Disk image |
| Linux | `linux.target: deb` | Debian package |

electron-builder supports [many more](https://www.electron.build).

## Build

Without flags, you get the platform you are on:

```sh
npm run build
```

Name platforms and architectures to choose:

```sh
npx vitron build --flags win,x64
npx vitron build --flags mac,arm64
npx vitron build --flags linux,x64
```

::: tip Build on the platform you build for
macOS apps can only be signed on macOS, and native modules are easiest to build on their own platform. A CI job for each platform is the reliable way to get all three. [Build on GitHub Actions](/recipes/ci) shows one.
:::

## Check it

Open the file in `dist/` and start the app. Try something that stores data, quit and start again: it should still be there.

Unsigned apps cause a warning on Windows and macOS. Set up signing in electron-builder before you publish.

::: info
We ran these steps on macOS. The Windows and Linux commands follow electron-builder's options and were not tried for this page.
:::
