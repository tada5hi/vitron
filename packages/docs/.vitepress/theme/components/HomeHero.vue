<script setup lang="ts">
import { useData, withBase } from 'vitepress';

const { frontmatter } = useData();
</script>

<template>
    <section class="vt-hero">
        <div class="vt-wrap inner">
            <div class="text">
                <h1>{{ frontmatter.hero.title }}</h1>
                <p class="lead">
                    {{ frontmatter.hero.description }}
                </p>
                <div class="actions">
                    <a
                        v-for="(action, index) in frontmatter.hero.actions"
                        :key="action.link"
                        :class="['button', { primary: index === 0 }]"
                        :href="withBase(action.link)"
                    >{{ action.text }}</a>
                </div>
                <code class="command">{{ frontmatter.hero.command }}</code>
            </div>
            <div class="stage">
                <!-- The logo's cat, split so the window sits between its body and its paws. Keep in sync with public/logo.svg. -->
                <svg
                    class="cat"
                    viewBox="30 10 200 150"
                    aria-hidden="true"
                >
                    <path
                        class="tail"
                        d="M184 140C182 108 208 104 205 72 202 50 181 53 182 69"
                    />
                    <g transform="translate(-6 0)">
                        <path
                            class="body"
                            d="M44 82 40 24 82 46H122L164 24 160 82C168 140 140 150 102 150 64 150 36 140 44 82Z"
                        />
                        <path
                            fill="#ffc0ae"
                            d="M50 38 53 62 70 50ZM154 38 151 62 134 50Z"
                        />
                        <g fill="#fff">
                            <circle
                                cx="80"
                                cy="84"
                                r="13"
                            />
                            <circle
                                cx="124"
                                cy="84"
                                r="13"
                            />
                        </g>
                        <g fill="#17384a">
                            <circle
                                cx="83"
                                cy="87"
                                r="7"
                            />
                            <circle
                                cx="121"
                                cy="87"
                                r="7"
                            />
                        </g>
                        <path
                            class="nose"
                            d="M97 100H107L102 106Z"
                        />
                        <path
                            class="mouth"
                            d="M90 110Q96 117 102 109 108 117 114 110"
                        />
                    </g>
                </svg>
                <div class="window">
                    <div class="bar">
                        <span>{{ frontmatter.hero.file }}</span>
                        <span
                            class="dots"
                            aria-hidden="true"
                        ><i /><i /><i /></span>
                    </div>
                    <slot />
                </div>
                <svg
                    class="cat paws"
                    viewBox="30 10 200 150"
                    aria-hidden="true"
                >
                    <path d="M50 126V144M136 126V144" />
                </svg>
            </div>
        </div>
    </section>
</template>

<style scoped>
.vt-hero {
    padding-block: 40px 88px;
    background: var(--vt-dark-bg);
    color: var(--vt-dark-fg);
}

.inner {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 40px 64px;
    align-items: center;
}

h1 {
    font-size: clamp(2.5rem, 5vw, 3.6rem);
    font-weight: 800;
    line-height: 1.04;
    letter-spacing: -0.03em;
    text-wrap: balance;
}

.lead {
    max-width: 44ch;
    margin: 20px 0 28px;
    color: var(--vt-dark-muted);
    font-size: 1.18rem;
    line-height: 1.55;
}

.actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
}

.button {
    display: inline-flex;
    align-items: center;
    min-height: 48px;
    padding: 0 22px;
    border: 1.5px solid #4a5562;
    border-radius: 10px;
    font-weight: 600;
    transition: background-color 0.15s;
}

.button:hover {
    background: rgb(255 255 255 / 0.08);
}

.button.primary {
    border-color: transparent;
    background: var(--vt-coral);
    color: var(--vt-on-coral);
}

.button.primary:hover {
    background: #f58268;
}

.command {
    display: block;
    margin-top: 28px;
    color: var(--vt-peach);
    font-family: var(--vp-font-family-mono);
    font-size: 0.95rem;
}

/* The cat's width drives how far the window sits below its head: the logo's window starts 114/200 of that width down. */
.stage {
    --cat: min(340px, 78vw);

    container-type: inline-size;
    position: relative;
    padding-top: calc(var(--cat) * 0.57);
}

.cat {
    position: absolute;
    top: 0;
    right: 24px;
    width: var(--cat);
}

.tail,
.mouth,
.paws path {
    fill: none;
    stroke: var(--vt-coral);
    stroke-linecap: round;
}

.tail {
    stroke-width: 19;
}

.paws {
    z-index: 2;
    pointer-events: none;
}

.paws path {
    stroke-width: 28;
}

.body {
    fill: var(--vt-coral);
    stroke: var(--vt-coral);
    stroke-width: 6;
    stroke-linejoin: round;
}

.nose {
    fill: #17384a;
    stroke: #17384a;
    stroke-width: 3;
    stroke-linejoin: round;
}

.mouth {
    stroke: #17384a;
    stroke-width: 4;
}

.window {
    position: relative;
    z-index: 1;
    overflow: hidden;
    border: 2px solid var(--vt-dark-border);
    border-radius: 16px;
    background: var(--vt-dark-deep);
}

.bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 52px;
    padding: 0 18px;
    background: #1c232c;
    color: #9aa5b1;
    font-family: var(--vp-font-family-mono);
    font-size: 0.8rem;
}

.dots {
    display: flex;
    gap: 7px;
}

.dots i {
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: #8b949e;
}

.window :deep(pre) {
    overflow-x: auto;
    margin: 0;
    padding: 22px 20px;
    font-family: var(--vp-font-family-mono);
    font-size: 0.86rem;
    line-height: 1.7;
}

.window :deep(:is(button.copy, span.lang)) {
    display: none;
}

.window :deep(.shiki span) {
    color: var(--shiki-dark, inherit);
}

/* On a narrow window the paws would cover the file name. */
@container (max-width: 530px) {
    .bar span:first-child {
        visibility: hidden;
    }
}

@media (min-width: 960px) {
    .inner {
        grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
    }
}
</style>
