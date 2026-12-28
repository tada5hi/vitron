# Changelog

## [3.0.0](https://github.com/tada5hi/vitron/compare/v2.1.3...v3.0.0) (2026-12-28)


### ⚠ BREAKING CHANGES

* packaged pages have the origin http://vitron.localhost, so cookies saved by earlier versions are not carried over and backends that restrict origins must allow it. A packaged app must import vitron/main before it is ready. buildDirectory must be inside the project and must not overlap a source directory. The built-in renderer build bundles dependencies and peerDependencies. The env config option is removed.
* invalid options in vitron.config fail with an error instead of being ignored or replaced by a default, and vitron dev fails if the port of a Nuxt, Next.js or custom renderer is already in use.
* an invalid port in the Vitron config or --port now fails instead of falling back to another port.
* custom renderer commands now run through a shell, and a failed renderer build stops vitron build.

### Features

* adopt dependency features, validate ports and style CLI output ([#1177](https://github.com/tada5hi/vitron/issues/1177)) ([b99ff5f](https://github.com/tada5hi/vitron/commit/b99ff5f8fd8cb879ffc2520bf04743b6cae9f637))
* harden renderer commands, add Next 14+ and end dev with Electron ([#1150](https://github.com/tada5hi/vitron/issues/1150)) ([19b2e26](https://github.com/tada5hi/vitron/commit/19b2e269c4728aacf72bf71ba493321d4f8f5e3c))
* report invalid config options and update dependencies ([#1180](https://github.com/tada5hi/vitron/issues/1180)) ([c57e671](https://github.com/tada5hi/vitron/commit/c57e671c718dbd7bd47bfb21660ec713a4f0d2d2)), refs [#1179](https://github.com/tada5hi/vitron/issues/1179)


### Bug Fixes

* keep packaged app storage and unblock the 3.0.0 release ([#1184](https://github.com/tada5hi/vitron/issues/1184)) ([1647f50](https://github.com/tada5hi/vitron/commit/1647f507bf80a1958911361805806f8bcf78b809))
* make scaffolded projects build on Linux and update the templates ([#1182](https://github.com/tada5hi/vitron/issues/1182)) ([0044394](https://github.com/tada5hi/vitron/commit/0044394ec76a80154633a191c4f86acfbc5dc6ae))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * vitron bumped from ^2.4.0 to ^3.0.0
