# `@vaporcss/plugin`

Consolidated Babel and bundler plugins for VaporCSS.

## Installation

```bash
npm install --save-dev @vaporcss/plugin
```

## Subpath Exports

Import the target matching your build tool:

- `@vaporcss/plugin/vite`
- `@vaporcss/plugin/rollup`
- `@vaporcss/plugin/rolldown`
- `@vaporcss/plugin/esbuild`
- `@vaporcss/plugin/webpack`
- `@vaporcss/plugin/rspack`
- `@vaporcss/plugin/babel`

Custom integration helpers (`transformVaporModule`, `compileStyleRules`, `CssDeadCodeFilter`, `StylesheetCollector`, etc.) are exported from `@vaporcss/plugin` only. `@vaporcss/plugin/babel` exports only the raw Babel plugin.
