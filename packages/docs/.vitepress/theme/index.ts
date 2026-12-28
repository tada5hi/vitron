import type { Theme } from 'vitepress';
import DefaultTheme from 'vitepress/theme-without-fonts';
import '@fontsource-variable/figtree/index.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import ProcessFlow from './components/ProcessFlow.vue';
import Layout from './Layout.vue';
import './style.css';

export default {
    extends: DefaultTheme,
    Layout,
    enhanceApp({ app }) {
        // Used across guide and recipe pages.
        app.component('ProcessFlow', ProcessFlow);
    },
} satisfies Theme;
