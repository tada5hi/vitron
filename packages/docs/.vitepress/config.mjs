import { defineConfig } from 'vitepress';

const hostname = 'https://vitron.tada5hi.net';
const description = 'Develop and package Electron apps for Windows, Linux and macOS with Vite.';

export default defineConfig({
    title: 'Vitron',
    description,
    lang: 'en-US',
    cleanUrls: true,
    lastUpdated: true,
    srcExclude: ['README.md'],
    sitemap: { hostname },

    head: [
        ['link', {
            rel: 'icon', 
            type: 'image/svg+xml', 
            href: '/logo.svg', 
        }],
        ['meta', { name: 'theme-color', content: '#ef6a4c' }],
        ['meta', { property: 'og:type', content: 'website' }],
        ['meta', { property: 'og:title', content: 'Vitron' }],
        ['meta', { property: 'og:description', content: description }],
        ['meta', { property: 'og:url', content: `${hostname}/` }],
        ['meta', { property: 'og:image', content: `${hostname}/social-preview.png` }],
        ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ],

    markdown: {
        // Code blocks stay dark in both color modes, like the window on the landing page.
        theme: 'github-dark-default',
    },

    themeConfig: {
        logo: '/logo.svg',
        search: { provider: 'local' },
        outline: { level: [2, 3] },
        socialLinks: [{ icon: 'github', link: 'https://github.com/tada5hi/vitron' }],
        editLink: {
            pattern: 'https://github.com/tada5hi/vitron/edit/master/packages/docs/:path',
            text: 'Edit this page on GitHub',
        },
        nav: [
            {
                text: 'Guide', 
                link: '/guide/', 
                activeMatch: '^/guide/', 
            },
            {
                text: 'Recipes', 
                link: '/recipes/', 
                activeMatch: '^/recipes/', 
            },
            {
                text: 'Reference', 
                link: '/reference/', 
                activeMatch: '^/reference/', 
            },
        ],
        sidebar: {
            '/guide/': [
                {
                    text: 'Start here',
                    items: [
                        { text: 'What is Vitron?', link: '/guide/' },
                        { text: 'Installation', link: '/guide/installation' },
                        { text: 'Quick start', link: '/guide/quick-start' },
                    ],
                },
                {
                    text: 'Essentials',
                    items: [
                        { text: 'The three processes', link: '/guide/processes' },
                        { text: 'Loading the renderer', link: '/guide/loading-the-renderer' },
                        { text: 'The preload bridge', link: '/guide/preload-bridge' },
                        { text: 'Customize Vite', link: '/guide/customize-vite' },
                        { text: 'Packaging', link: '/guide/packaging' },
                    ],
                },
                {
                    text: 'Digging deeper',
                    items: [
                        { text: 'The development session', link: '/guide/development-session' },
                        { text: 'Security and origins', link: '/guide/security' },
                        { text: 'Troubleshooting', link: '/guide/troubleshooting' },
                    ],
                },
                {
                    text: 'Migration',
                    items: [
                        { text: 'An existing Electron app', link: '/guide/existing-app' },
                        { text: 'From Vitron 2', link: '/guide/migration-v2' },
                    ],
                },
            ],
            '/recipes/': [
                {
                    text: 'Recipes',
                    items: [
                        { text: 'Overview', link: '/recipes/' },
                        { text: 'Call Electron from the page', link: '/recipes/call-electron' },
                        { text: 'Open several windows', link: '/recipes/several-windows' },
                        { text: 'Talk to a backend', link: '/recipes/backend' },
                    ],
                },
                {
                    text: 'Renderers',
                    items: [
                        { text: 'Add Vue or React', link: '/recipes/vue-react' },
                        { text: 'Nuxt renderer', link: '/recipes/nuxt' },
                        { text: 'Next.js renderer', link: '/recipes/next' },
                    ],
                },
                {
                    text: 'Shipping',
                    items: [
                        { text: 'Package for each platform', link: '/recipes/packaging' },
                        { text: 'Test your app', link: '/recipes/testing' },
                        { text: 'Build on GitHub Actions', link: '/recipes/ci' },
                        { text: 'List bundled licenses', link: '/recipes/licenses' },
                    ],
                },
            ],
            '/reference/': [
                {
                    text: 'Reference',
                    items: [
                        { text: 'Overview', link: '/reference/' },
                        { text: 'CLI', link: '/reference/cli' },
                        { text: 'Configuration', link: '/reference/configuration' },
                        { text: 'Runtime helpers', link: '/reference/runtime' },
                    ],
                },
            ],
        },
    },
});
