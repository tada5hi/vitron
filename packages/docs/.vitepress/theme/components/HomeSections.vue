<script setup lang="ts">
import { useData, withBase } from 'vitepress';

const { frontmatter } = useData();
</script>

<template>
    <section class="save">
        <div class="vt-wrap split">
            <h2 class="vt-heading">
                {{ frontmatter.save.title }}
            </h2>
            <dl>
                <div
                    v-for="item in frontmatter.save.items"
                    :key="item.name"
                >
                    <dt>{{ item.name }}</dt>
                    <dd>{{ item.text }}</dd>
                </div>
            </dl>
        </div>
    </section>

    <section class="vt-section">
        <div class="vt-wrap">
            <h2 class="vt-heading">
                {{ frontmatter.commands.title }}
            </h2>
            <div class="commands">
                <div
                    v-for="item in frontmatter.commands.items"
                    :key="item.name"
                >
                    <h3>{{ item.name }}</h3>
                    <p>{{ item.text }}</p>
                    <code>{{ item.command }}</code>
                </div>
            </div>
        </div>
    </section>

    <section class="vt-section features">
        <div class="vt-wrap">
            <h2 class="vt-heading">
                {{ frontmatter.features.title }}
            </h2>
            <dl>
                <div
                    v-for="item in frontmatter.features.items"
                    :key="item.name"
                >
                    <dt>{{ item.name }}</dt>
                    <dd class="muted">
                        {{ item.text }}
                    </dd>
                </div>
            </dl>
        </div>
    </section>

    <section class="vt-section recipes">
        <div class="vt-wrap split">
            <div>
                <h2 class="vt-heading">
                    {{ frontmatter.recipes.title }}
                </h2>
                <p class="muted">
                    {{ frontmatter.recipes.text }}
                </p>
            </div>
            <div class="list">
                <a
                    v-for="item in frontmatter.recipes.items"
                    :key="item.link"
                    :href="withBase(item.link)"
                >
                    <strong>{{ item.name }}</strong>
                    <span class="muted">{{ item.text }}</span>
                </a>
            </div>
        </div>
    </section>
</template>

<style scoped>
.split {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 28px 64px;
}

.muted {
    color: var(--vp-c-text-2);
}

.save {
    padding-block: 56px;
    background: var(--vt-coral);
    color: var(--vt-on-coral);
}

dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
    gap: 20px 36px;
    margin: 0;
}

dt {
    font-size: 1.2rem;
    font-weight: 700;
}

dd {
    margin: 2px 0 0;
}

.commands {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
    gap: 36px 48px;
    margin-top: 36px;
}

.commands > div {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.commands h3 {
    font-size: 1.35rem;
    font-weight: 700;
}

.commands p {
    color: var(--vp-c-text-2);
}

.commands code {
    overflow-x: auto;
    margin-top: auto;
    padding: 12px 14px;
    border-radius: 10px;
    background: var(--vt-band);
    font-family: var(--vp-font-family-mono);
    font-size: 0.88rem;
    white-space: nowrap;
}

.features {
    background: var(--vt-band);
}

.features dl {
    grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
    gap: 32px 48px;
    margin-top: 36px;
}

.recipes .vt-heading + p {
    max-width: 36ch;
    margin-top: 12px;
}

.list {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
    column-gap: 40px;
}

.list a {
    display: flex;
    flex-direction: column;
    padding: 18px 0;
    border-top: 1px solid var(--vp-c-border);
}

.list strong {
    font-size: 1.1rem;
    font-weight: 700;
}

.list a:hover strong {
    color: var(--vp-c-brand-1);
}

@media (min-width: 960px) {
    .split {
        grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    }
}
</style>
