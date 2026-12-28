# Add Vue or React

The built-in renderer is a normal Vite project, so a framework needs its packages, its Vite plugin and a place to start.

## Install

::: code-group

```sh [Vue]
npm install --save-dev vue @vitejs/plugin-vue
```

```sh [React]
npm install --save-dev react react-dom @vitejs/plugin-react \
    @types/react @types/react-dom
```

:::

## Add the plugin

::: code-group

```js [Vue]
// vitron.config.mjs
import vue from '@vitejs/plugin-vue';

export default {
    port: 9000,
    rendererConfig: () => ({ plugins: [vue()] }),
};
```

```js [React]
// vitron.config.mjs
import react from '@vitejs/plugin-react';

export default {
    port: 9000,
    rendererConfig: () => ({ plugins: [react()] }),
};
```

:::

## Write a component

::: code-group

```vue [Vue]
<!-- src/renderer/App.vue -->
<script setup lang="ts">
import { ref } from 'vue';

const count = ref(0);
</script>

<template>
    <button @click="count++">Clicked {{ count }} times</button>
</template>
```

```tsx [React]
// src/renderer/App.tsx
import { useState } from 'react';

export default function App() {
    const [count, setCount] = useState(0);

    return (
        <button onClick={() => setCount(count + 1)}>
            Clicked {count} times
        </button>
    );
}
```

:::

## Start it

For React, rename `main.ts` to `main.tsx` and change the script in `index.html` to match.

::: code-group

```ts [Vue]
// src/renderer/main.ts
import { createApp } from 'vue';
import App from './App.vue';

createApp(App).mount('#app');
```

```tsx [React]
// src/renderer/main.tsx
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('app')!).render(<App />);
```

:::

Both replace what is inside the scaffold's `<main id="app">`, so you can empty that element.

## Check it

Run `npm run dev` and click the button. Then change its text and save: the window updates without a restart.

Other frameworks with a Vite plugin work the same way.
