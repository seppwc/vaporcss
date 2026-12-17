# VaporCSS Documentation & Playground

This app hosts the documentation site and interactive browser playground for VaporCSS, built with [Nextra](https://nextra.site) and Next.js.

## Local Development

Run commands from the repository root with `pnpm`:

1. Install dependencies and build workspace packages:

   ```bash
   pnpm install
   pnpm build
   ```

2. Start the docs and playground dev server:

   ```bash
   pnpm --filter docs dev
   ```

3. Open `http://localhost:3000` in your browser.

## Production Build

Build the static documentation site from the repository root:

```bash
pnpm --filter docs build
```

## Structure

- `pages/docs/`: Guides and API reference pages (`installation`, `styles`, `themes`, `API`).
- `pages/playground/`: Interactive browser playground powered by CodeMirror, TypeScript VFS, and `@vaporcss/core`.
- `components/`: Shared UI, logo, and playground components.
