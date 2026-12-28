<script setup lang="ts">
import DefaultTheme from 'vitepress/theme-without-fonts';
import SiteFooter from './components/SiteFooter.vue';

const DefaultLayout = DefaultTheme.Layout;
</script>

<template>
    <DefaultLayout>
        <template #layout-bottom>
            <SiteFooter />
        </template>
    </DefaultLayout>
</template>
