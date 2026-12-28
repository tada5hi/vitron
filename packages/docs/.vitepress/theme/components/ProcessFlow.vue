<script setup lang="ts">
defineProps<{ steps: { name: string, text: string }[] }>();
</script>

<template>
    <ol class="flow">
        <li
            v-for="step in steps"
            :key="step.name"
        >
            <strong>{{ step.name }}</strong>
            <span>{{ step.text }}</span>
        </li>
    </ol>
</template>

<style scoped>
.vp-doc .flow {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 24px 0;
    padding: 0;
    list-style: none;
}

.vp-doc .flow li {
    display: flex;
    flex: 1 1 150px;
    flex-direction: column;
    margin: 0;
    padding: 14px 16px;
    border-radius: 12px;
    background: var(--vt-tint);
    line-height: 1.5;
}

.flow span {
    font-size: 0.875rem;
}
</style>
