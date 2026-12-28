# @vitron/docs

The [VitePress](https://vitepress.dev) site for Vitron, published at [vitron.tada5hi.net](https://vitron.tada5hi.net). Private, not published to npm.

```sh
# from the repository root
npm run dev --workspace=packages/docs
npm run build --workspace=packages/docs
```

- Pages live in `guide/`, `recipes/` and `reference/`. Navigation and sidebars are in `.vitepress/config.mjs`.
- The landing page's text is in the frontmatter of `index.md`.
- Some code blocks are imported from `examples/`, so changes there appear here.
