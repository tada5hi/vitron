# Customize Vite

Vitron generates a Vite configuration for each process. Change it with `mainConfig`, `preloadConfig` and `rendererConfig` in your Vitron configuration.

## Extend it

Return an object. Your values win, nested objects are merged and arrays are joined:

```js
// vitron.config.mjs
import vue from '@vitejs/plugin-vue';

export default {
    port: 9000,
    rendererConfig: () => ({ plugins: [vue()] }),
};
```

## Replace parts of it

Change the object you receive and return nothing. This bundles `lodash` into the main process instead of loading it at runtime:

```js
export default {
    mainConfig: (config) => {
        const { rolldownOptions } = config.build;

        rolldownOptions.external = rolldownOptions.external
            .filter((name) => name !== 'lodash');
    },
};
```

::: warning
Vitron uses Vite 8. Put bundler settings in `build.rolldownOptions`. A `build.rollupOptions` value from these functions is ignored.
:::

## Console messages in the terminal

In development, warnings, errors and unhandled failures from the page also appear in your terminal. To turn that off:

```js
export default {
    rendererConfig: () => ({ server: { forwardConsole: false } }),
};
```

## Nuxt and Next.js

`rendererConfig` applies to the built-in Vite renderer. Nuxt and Next.js read their own configuration files.
