# From Vitron 2

Vitron 3 moves to Vite 8 and gives packaged apps a fixed address. Go through these points in order.

## Requirements

- Use Node.js 24.15 or newer.
- Vitron's helpers are ES modules only. Use `import`, not `require()`.

## Packaged apps

- **The origin is now `http://vitron.localhost`.** Allow it in backends that restrict origins. Version 2 used `http://127.0.0.1`, and cookies saved there are not carried over, so people have to sign in again.
- **Import `vitron/main` at the top of your main entry**, before the app is ready.

## Configuration

- Invalid options now stop Vitron with an error. Before, they were ignored or replaced with a default.
- Remove the `env` option. The command sets it.
- `buildDirectory` must be inside your project and must not overlap a source directory.
- An invalid or occupied port is an error. Vitron no longer picks another one.

## Command line

`vitron build` takes several flags as one value, separated by commas:

```sh
vitron build --flags mac,x64
```

## Builds

- The built-in renderer now bundles all your dependencies.
- Move bundler settings from `build.rollupOptions` to `build.rolldownOptions`. The old name is ignored.
- Custom renderer commands run in a shell, and a failing one stops the build.
- Default imports of external CommonJS packages that set `__esModule` now give `exports.default`. Nothing warns about this, so check those imports in your main and preload code.
- Next.js must be version 14 or newer.
