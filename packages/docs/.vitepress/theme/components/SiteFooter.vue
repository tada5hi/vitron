<script setup lang="ts">
import { withBase } from 'vitepress';

const columns = [
    {
        title: 'Guide',
        links: [
            { text: 'Quick start', link: '/guide/quick-start' },
            { text: 'The three processes', link: '/guide/processes' },
            { text: 'Packaging', link: '/guide/packaging' },
            { text: 'Troubleshooting', link: '/guide/troubleshooting' },
        ],
    },
    {
        title: 'Recipes',
        links: [
            { text: 'Call Electron from the page', link: '/recipes/call-electron' },
            { text: 'Add Vue or React', link: '/recipes/vue-react' },
            { text: 'Nuxt renderer', link: '/recipes/nuxt' },
            { text: 'Next.js renderer', link: '/recipes/next' },
        ],
    },
    {
        title: 'Reference',
        links: [
            { text: 'CLI', link: '/reference/cli' },
            { text: 'Configuration', link: '/reference/configuration' },
            { text: 'Runtime helpers', link: '/reference/runtime' },
            { text: 'Changelog', link: 'https://github.com/tada5hi/vitron/blob/master/packages/vitron/CHANGELOG.md' },
        ],
    },
];

const resolve = (link: string) => (link.startsWith('/') ? withBase(link) : link);
</script>

<template>
    <footer class="vt-footer">
        <div class="vt-wrap inner">
            <div class="about">
                <img
                    :src="withBase('/logo.svg')"
                    width="56"
                    height="56"
                    alt=""
                >
                <p>
                    Released under the MIT License.<br>
                    Copyright © 2021-present Peter Placzek
                </p>
            </div>
            <nav
                v-for="column in columns"
                :key="column.title"
                :aria-label="column.title"
            >
                <p class="title">
                    {{ column.title }}
                </p>
                <a
                    v-for="item in column.links"
                    :key="item.link"
                    :href="resolve(item.link)"
                >{{ item.text }}</a>
            </nav>
        </div>
    </footer>
</template>

<style scoped>
.vt-footer {
    position: relative;
    /* Above the desktop sidebar (25), below the mobile drawer (60). */
    z-index: 26;
    background: var(--vt-dark-deep);
    color: var(--vt-dark-fg);
}

.inner {
    display: flex;
    flex-wrap: wrap;
    gap: 32px;
    padding-block: 48px 40px;
}

.about {
    flex: 2 1 260px;
}

.about p {
    margin-top: 10px;
    color: var(--vt-dark-muted);
}

nav {
    display: flex;
    flex: 1 1 170px;
    flex-direction: column;
}

.title {
    margin-bottom: 4px;
    font-weight: 700;
}

a {
    padding-block: 5px;
    color: var(--vt-dark-muted);
}

a:hover {
    color: var(--vt-peach);
}
</style>
