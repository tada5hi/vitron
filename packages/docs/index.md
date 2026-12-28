---
layout: page
pageClass: vt-home
title: Vitron
titleTemplate: Desktop apps with Vite and Electron
hero:
  title: Your web app, in a desktop window
  description: Vitron develops and builds Electron apps with Vite. One command runs your renderer, main process and preload together; another packages them for Windows, Linux and macOS.
  command: npx vitron@latest init
  file: src/main/index.ts
  actions:
    - { text: Get started, link: /guide/quick-start }
    - { text: Browse recipes, link: /recipes/ }
save:
  title: Save a file. The right thing restarts.
  items:
    - { name: Renderer, text: Vite updates the open page. }
    - { name: Preload, text: The window reloads. }
    - { name: Main, text: Electron restarts. }
commands:
  title: Three commands from folder to installer
  items:
    - name: Scaffold
      text: Creates the main, preload and renderer sources, and keeps files you already have.
      command: npx vitron init
    - name: Develop
      text: Starts your renderer and Electron, and stops both when you quit the app.
      command: npx vitron dev
    - name: Package
      text: Builds all three processes, then hands them to electron-builder.
      command: npx vitron build
recipes:
  title: Recipes for the next step
  text: Each recipe solves one task, starting from the app that vitron init creates.
  items:
    - { name: Call Electron from the page, text: A narrow bridge to the main process and back., link: /recipes/call-electron }
    - { name: Add Vue or React, text: Plug a framework into the built-in Vite renderer., link: /recipes/vue-react }
    - { name: Nuxt renderer, text: 'Develop with Nuxt, package its static pages.', link: /recipes/nuxt }
    - { name: Next.js renderer, text: App Router with a static export., link: /recipes/next }
    - { name: Open several windows, text: 'One renderer, a different view in each window.', link: /recipes/several-windows }
    - { name: Talk to a backend, text: CORS for an app without a public address., link: /recipes/backend }
    - { name: Package for each platform, text: 'App identity, targets and flags.', link: /recipes/packaging }
    - { name: List bundled licenses, text: A license file for each process., link: /recipes/licenses }
---

<script setup>
import HomeHero from './.vitepress/theme/components/HomeHero.vue';
import HomeSections from './.vitepress/theme/components/HomeSections.vue';
</script>

<HomeHero>

```ts
import { app, BrowserWindow } from 'electron';
import { serve } from 'vitron/main';

// localhost while you develop,
// vitron.localhost once packaged
app.whenReady().then(() => serve(
    new BrowserWindow(),
    { port: process.env.PORT },
));
```

</HomeHero>

<HomeSections />
