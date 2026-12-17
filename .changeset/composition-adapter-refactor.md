---
"@vaporcss/plugin": major
---

Refactor `@vaporcss/plugin` to a composition-based adapter design and make `@vaporcss/plugin/babel` export only the raw Babel plugin.

- `@vaporcss/plugin/babel` no longer re-exports integration helpers (`transformVaporModule`, `compileStyleRules`, `CssDeadCodeFilter`, `StylesheetCollector`, etc.); import them from `@vaporcss/plugin` instead.
- Removed `AdapterFactory`, `BundlerAdapter` (abstract class), `StandardBundlerAdapter`, and `VaporBundlerAdapter` from `@vaporcss/plugin` public exports.
- Unsupported bundler frameworks passed to `unplugin` now throw instead of silently falling back to Rollup.
