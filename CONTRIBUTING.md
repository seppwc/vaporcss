# Contributing to VaporCSS

Thank you for your interest in contributing to VaporCSS! Please take a moment to review these guidelines before opening an issue or pull request.

## Prerequisites

- **Node.js**: See `.nvmrc` for the target version (Node 20+ recommended).
- **pnpm**: Managed via `packageManager` in `package.json` (`pnpm@10.x`).

## Local Setup

1. Fork and clone the repository:

   ```bash
   git clone https://github.com/seppwc/vaporcss.git
   cd vaporcss
   ```

2. Install dependencies:

   ```bash
   pnpm install
   ```

3. Build all workspace packages:

   ```bash
   pnpm build
   ```

## Useful Commands

| Command | Description |
| --- | --- |
| `pnpm build` | Build all packages and apps via Turborepo |
| `pnpm test` | Run all Vitest test suites |
| `pnpm lint` | Run ESLint across all packages |
| `pnpm format` | Format files with Prettier |
| `pnpm --filter docs dev` | Start the Nextra docs & playground site locally |

## Monorepo Structure

- `packages/core`: Pure domain compiler, CSS rule sorting, and stylesheet generation (`@vaporcss/core`)
- `packages/vaporcss`: Public TypeScript APIs and types (`vaporcss`)
- `packages/babel-plugin`: Babel AST transforms and bundler helpers (`@vaporcss/babel-plugin`)
- `packages/vite-plugin`: Vite integration (`@vaporcss/vite-plugin`)
- `packages/rollup-plugin`: Rollup integration (`@vaporcss/rollup-plugin`)
- `apps/docs`: Documentation site and interactive playground

## Pull Request Guidelines

1. Keep pull requests focused on a single bug fix or feature.
2. Follow [Conventional Commits](https://www.conventionalcommits.org/) (e.g., `feat:`, `fix:`, `docs:`, `refactor:`, `test:`).
3. Add or update unit tests for any behavior changes.
4. Update documentation in `README.md`, `packages/*/README.md`, and `apps/docs/pages/**` when public APIs or options change.
5. Ensure `pnpm build`, `pnpm test`, and `pnpm lint` pass before submitting.
6. If your change affects a published package, add a changeset with `pnpm changeset` if appropriate.

## Community

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).
