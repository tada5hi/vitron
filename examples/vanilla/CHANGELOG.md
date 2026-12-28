# Change Log

## [3.0.0](https://github.com/tada5hi/vitron/compare/v2.1.3...v3.0.0) (2026-12-28)


### ⚠ BREAKING CHANGES

* packaged pages have the origin http://vitron.localhost, so cookies saved by earlier versions are not carried over and backends that restrict origins must allow it. A packaged app must import vitron/main before it is ready. buildDirectory must be inside the project and must not overlap a source directory. The built-in renderer build bundles dependencies and peerDependencies. The env config option is removed.
* invalid options in vitron.config fail with an error instead of being ignored or replaced by a default, and vitron dev fails if the port of a Nuxt, Next.js or custom renderer is already in use.
* an invalid port in the Vitron config or --port now fails instead of falling back to another port.
* custom renderer commands now run through a shell, and a failed renderer build stops vitron build.
* **dev:** Vitron now provides import-only ESM exports, no longer publishes CommonJS artifacts, and requires Node.js >=24.15.0.

### Features

* adopt dependency features, validate ports and style CLI output ([#1177](https://github.com/tada5hi/vitron/issues/1177)) ([b99ff5f](https://github.com/tada5hi/vitron/commit/b99ff5f8fd8cb879ffc2520bf04743b6cae9f637))
* harden renderer commands, add Next 14+ and end dev with Electron ([#1150](https://github.com/tada5hi/vitron/issues/1150)) ([19b2e26](https://github.com/tada5hi/vitron/commit/19b2e269c4728aacf72bf71ba493321d4f8f5e3c))
* report invalid config options and update dependencies ([#1180](https://github.com/tada5hi/vitron/issues/1180)) ([c57e671](https://github.com/tada5hi/vitron/commit/c57e671c718dbd7bd47bfb21660ec713a4f0d2d2)), refs [#1179](https://github.com/tada5hi/vitron/issues/1179)


### Bug Fixes

* keep packaged app storage and unblock the 3.0.0 release ([#1184](https://github.com/tada5hi/vitron/issues/1184)) ([1647f50](https://github.com/tada5hi/vitron/commit/1647f507bf80a1958911361805806f8bcf78b809))
* make scaffolded projects build on Linux and update the templates ([#1182](https://github.com/tada5hi/vitron/issues/1182)) ([0044394](https://github.com/tada5hi/vitron/commit/0044394ec76a80154633a191c4f86acfbc5dc6ae))
* serialize Electron restarts and add Playwright coverage ([#1144](https://github.com/tada5hi/vitron/issues/1144)) ([08e07a5](https://github.com/tada5hi/vitron/commit/08e07a519ea55e6924a1fb7d1db7b7c6cf727351))


### Code Refactoring

* **dev:** own the dev lifecycle and move to routup 6 ([#1147](https://github.com/tada5hi/vitron/issues/1147)) ([706839a](https://github.com/tada5hi/vitron/commit/706839a5a1e5edc186d40622d0a16286c708dc6c))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * vitron bumped from ^2.4.0 to ^3.0.0

## [2.1.3](https://github.com/tada5hi/vitron/compare/v2.1.2...v2.1.3) (2025-04-04)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * vitron bumped from ^2.3.0 to ^2.4.0

## [2.1.2](https://github.com/tada5hi/vitron/compare/v2.1.1...v2.1.2) (2024-06-29)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * vitron bumped from ^2.2.0 to ^2.3.0

## [2.1.1](https://github.com/tada5hi/vitron/compare/v2.1.0...v2.1.1) (2024-05-20)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * vitron bumped from ^2.1.0 to ^2.2.0

## [2.1.0](https://github.com/tada5hi/vitron/compare/examples-vanilla-v2.0.0...examples-vanilla-v2.1.0) (2024-01-13)


### Miscellaneous Chores

* **examples-vanilla:** Synchronize main versions


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * vitron bumped from ^2.0.0 to ^2.1.0

## 2.0.0

### Major Changes

- [`219439d`](https://github.com/tada5hi/vitron/commit/219439d03b8fcb52e6cce81f8c39276bc7bd4db9) Thanks [@tada5hi](https://github.com/tada5hi)! - bump version

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [2.0.0-alpha.4](https://github.com/tada5hi/vitron/compare/v2.0.0-alpha.3...v2.0.0-alpha.4) (2023-09-17)

**Note:** Version bump only for package vanilla

# [2.0.0-alpha.3](https://github.com/tada5hi/vitron/compare/v2.0.0-alpha.2...v2.0.0-alpha.3) (2023-09-17)

### Features

- provide exports for main, preload & renderer ([0ed7c56](https://github.com/tada5hi/vitron/commit/0ed7c561f07ae7feb26829e4baa95b5315a7835a))

# [2.0.0-alpha.2](https://github.com/tada5hi/vitron/compare/v2.0.0-alpha.1...v2.0.0-alpha.2) (2023-08-29)

### Features

- pick random port for renderer process ([79d65f6](https://github.com/tada5hi/vitron/commit/79d65f69500c9d01175dde1633a5cef2879edd2a))

# [2.0.0-alpha.1](https://github.com/tada5hi/vitron/compare/v2.0.0-alpha.0...v2.0.0-alpha.1) (2023-08-28)

**Note:** Version bump only for package vanilla

# [2.0.0-alpha.0](https://github.com/tada5hi/vitron/compare/v1.3.2...v2.0.0-alpha.0) (2023-08-28)

### Features

- refactor code base + custom preload bundling ([fbe0f37](https://github.com/tada5hi/vitron/commit/fbe0f3759c090715916bb00df09e5f6fe05ba2a9))
- utility package for main process ([a98dffc](https://github.com/tada5hi/vitron/commit/a98dffc4c371cc427e2d4b9a4811ffee6aa5fe93))

### BREAKING CHANGES

- public options api changed

## [1.3.2](https://github.com/tada5hi/vitron/compare/v1.3.1...v1.3.2) (2023-08-23)

**Note:** Version bump only for package vanilla

## [1.3.1](https://github.com/tada5hi/vitron/compare/v1.3.0...v1.3.1) (2023-08-15)

**Note:** Version bump only for package vanilla

# [1.3.0](https://github.com/tada5hi/vitron/compare/v1.2.0...v1.3.0) (2023-07-23)

### Features

- add examples for nuxt + vanilla & switched to monorepo ([de996f9](https://github.com/tada5hi/vitron/commit/de996f951412f5a42acc865bd00858ac008cd1a3))
