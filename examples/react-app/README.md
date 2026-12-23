# VaporCSS React Example App

A single React + TypeScript application (`src/`) configured with build scripts for every `@vaporcss/plugin` target:

- `pnpm build:vite` — `@vaporcss/plugin/vite` (`configs/vite.config.ts`)
- `pnpm dev:vite` — Vite dev server with automatic dev stylesheet injection
- `pnpm build:rollup` — `@vaporcss/plugin/rollup` (`scripts/build-rollup.mjs`)
- `pnpm build:rolldown` — `@vaporcss/plugin/rolldown` (`scripts/build-rolldown.mjs`)
- `pnpm build:esbuild` — `@vaporcss/plugin/esbuild` (`scripts/build-esbuild.mjs`)
- `pnpm build:webpack` — `@vaporcss/plugin/webpack` (`scripts/build-webpack.mjs`)
- `pnpm build:rspack` — `@vaporcss/plugin/rspack` (`scripts/build-rspack.mjs`)
- `pnpm build:babel` — `@vaporcss/plugin/babel` + `compileStyleRules` (`scripts/build-babel.mjs`)

Run `pnpm build` to run all 7 builds, or `pnpm test` to execute the integration test suite across all plugin targets.
