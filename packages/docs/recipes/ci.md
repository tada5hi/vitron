# Build on GitHub Actions

Let GitHub build your app on Windows, macOS and Linux whenever you push a version tag.

## Add the workflow

```yaml
# .github/workflows/build.yml
name: Build

on:
    push:
        tags: ['v*']
    workflow_dispatch:

permissions:
    contents: read

jobs:
    build:
        strategy:
            fail-fast: false
            matrix:
                os: [windows-latest, macos-latest, ubuntu-latest]
        runs-on: ${{ matrix.os }}
        steps:
            - uses: actions/checkout@v7
            - uses: actions/setup-node@v4
              with:
                  node-version: 24
                  cache: npm
            - run: npm ci
            - run: npm run build
            - uses: actions/upload-artifact@v7
              with:
                  name: app-${{ matrix.os }}
                  path: |
                      dist/*.exe
                      dist/*.dmg
                      dist/*.deb
                  if-no-files-found: error
```

Each machine builds for its own platform and processor. `npm ci` needs a committed `package-lock.json`.

## Start a build

```sh
git tag v1.0.0
git push origin v1.0.0
```

You can also start it by hand from the Actions tab, thanks to `workflow_dispatch`.

## Check it

Open the run in the Actions tab. When it is done, it lists one download for each platform.

## Good to know

- **The apps are not signed.** Windows and macOS warn people who open them. electron-builder reads signing certificates from [environment variables](https://www.electron.build/code-signing), which belong in your repository's secrets.
- **Nothing is published.** The scaffold sets `publish: null`, so the files are only attached to the run.
- **To test before you build**, add `npm test` as a step. On Linux, use `xvfb-run --auto-servernum npm test`. See [Test your app](/recipes/testing).

::: info
This workflow uses the same build command as the other recipes, but we have not run it on GitHub for this page.
:::
