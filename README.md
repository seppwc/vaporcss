<picture>
  <source media="(prefers-color-scheme: dark)" srcset="/.github/logo-dark.svg">
  <img style="display:flex; margin: 0 auto 0;" width="420" src="/.github/logo.svg" alt="VaporCSS" onerror="this.style.display = 'none';">
</picture>

<h5 align="center">A Zero-Runtime, Type-Safe CSS-in-JS Compiler That Emits Atomic CSS</h5>

<p align="center">
  <a href="https://www.npmjs.com/package/vaporcss"><img src="https://img.shields.io/npm/v/vaporcss?color=cb3837&logo=npm" alt="npm version" /></a>
  <a href="https://github.com/seppwc/vaporcss/actions/workflows/ci.yml"><img src="https://github.com/seppwc/vaporcss/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/seppwc/vaporcss/blob/main/.nvmrc"><img src="https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white" alt="Node.js >= 20" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-%3E%3D5.4-3178C6?logo=typescript&logoColor=white" alt="TypeScript >= 5.4" /></a>
  <a href="https://www.npmjs.com/package/vaporcss"><img src="https://img.shields.io/npm/l/vaporcss" alt="License" /></a>
</p>

<p align="center">
  Write typed style objects in JavaScript or TypeScript. VaporCSS compiles them at build time into plain class-name strings and one deduplicated atomic stylesheet (<code>vapor.css</code>).
</p>

## Why VaporCSS?

- **Zero runtime overhead**: Macro calls (`defineStyles`, `defineVar`, `defineTheme`, `defineKeyframes`, `defineGlobalStyles`) evaporate during the build. Only plain string objects remain in your JavaScript bundle, making VaporCSS ready for React Server Components, SSR, and static sites.
- **Full TypeScript & `csstype` safety**: Get editor autocomplete and type checking for CSS properties, pseudo-classes, `@media` queries, and theme tokens without long utility strings in your markup.
- **Framework and bundler agnostic**: Use VaporCSS with React, Vue, Preact, Solid, Svelte, or vanilla TypeScript via `@vaporcss/plugin` (`vite`, `rollup`, `rolldown`, `esbuild`, `webpack`, `rspack`, `babel`).
- **Small, predictable CSS output**: Repeated declarations share one atomic class. VaporCSS orders `@layer` rules, `@media` queries, `@supports` queries, and LVHA pseudo-classes deterministically, prunes unused CSS during bundle builds, and supports `lightningcss` post-processing.
- **Real JavaScript composition**: Reuse local constants, cross-file token imports, static expressions, and object spreads with no separate CSS preprocessor or safelist config.

## Installation

Requires **Node.js `>=20`** and (if using TypeScript) **TypeScript `>=5.4`**.

Install `vaporcss` and `@vaporcss/plugin` as development dependencies:

```bash
npm install -D vaporcss @vaporcss/plugin
# or
yarn add -D vaporcss @vaporcss/plugin
# or
pnpm add -D vaporcss @vaporcss/plugin
```

> **Pre-`0.3.0` (`0.2.x`, deprecated):** Install `@vaporcss/vite-plugin`, `@vaporcss/rollup-plugin`, or `@vaporcss/babel-plugin` instead of `@vaporcss/plugin`.

Import the subpath for your bundler or Babel target:

- `@vaporcss/plugin/vite`
- `@vaporcss/plugin/rollup`
- `@vaporcss/plugin/rolldown`
- `@vaporcss/plugin/esbuild`
- `@vaporcss/plugin/webpack`
- `@vaporcss/plugin/rspack`
- `@vaporcss/plugin/babel`

Add the plugin to your bundler config (for example, Vite):

```ts
import { defineConfig } from "vite";
import vapor from "@vaporcss/plugin/vite";

export default defineConfig({
  plugins: [vapor()],
});
```

## Usage

### Defining Styles

Write styles with `defineStyles`:

```tsx
import { defineStyles } from "vaporcss";

const styles = defineStyles({
  container: {
    background: "#232322",
    color: "white",
    ":hover": {
      background: "#333332",
    },
    "@media (min-width: 768px)": {
      color: "whitesmoke",
    },
  },
  button: {
    background: "indigo",
    color: "white",
  },
});

export function MyComponent() {
  return (
    <div className={styles.container}>
      <p>Hello VaporCSS</p>
      <button className={styles.button}>Click me</button>
    </div>
  );
}
```

Compiled JavaScript output:

```tsx
const styles = {
  container: "container vpr-251079d4 vpr-100c70e3 vpr-5d576aa2 vpr-4d171c26",
  button: "button vpr-2a9e0b7 vpr-100c70e3",
};

export function MyComponent() {
  return (
    <div className={styles.container}>
      <p>Hello VaporCSS</p>
      <button className={styles.button}>Click me</button>
    </div>
  );
}
```

Generated CSS output (`vapor.css`):

```css
.vpr-251079d4 {
  background: #232322;
}
.vpr-100c70e3 {
  color: white;
}
.vpr-5d576aa2:hover {
  background: #333332;
}
@media (min-width: 768px) {
  .vpr-4d171c26 {
    color: whitesmoke;
  }
}
.vpr-2a9e0b7 {
  background: indigo;
}
```

### Style Variants with `defineVariant`

Define type-safe component variants with optional `base`, `variants`, `compoundVariants`, and `defaultVariants`:

```tsx
import { defineVariant } from "vaporcss";

const button = defineVariant({
  base: {
    borderRadius: "6px",
    fontWeight: 600,
  },
  variants: {
    intent: {
      primary: { background: "indigo", color: "white" },
      secondary: { background: "#e5e7eb", color: "#111827" },
    },
    size: {
      sm: { padding: "4px 8px" },
      md: { padding: "8px 16px" },
    },
  },
  defaultVariants: {
    intent: "primary",
    size: "md",
  },
});

// button({ intent: "secondary", size: "sm" }) -> "vpr-... vpr-..."
```

### Scoped CSS Variables

Define and override CSS custom properties safely with `defineVar`:

```tsx
import { useState } from "react";
import { defineStyles, defineVar } from "vaporcss";

const primary = defineVar("red");

const styles = defineStyles({
  container: {
    background: primary,
    color: "white",
  },
  button: {
    background: "indigo",
    color: "white",
  },
});

export function MyComponent() {
  const [toggle, setToggle] = useState(false);

  return (
    <div
      className={styles.container}
      style={{ [primary]: toggle ? "green" : undefined }}
    >
      <p>Hello VaporCSS</p>
      <button
        onClick={() => setToggle((prev) => !prev)}
        className={styles.button}
      >
        Click me
      </button>
    </div>
  );
}
```

Compiled JavaScript output:

```tsx
const styles = {
  container: "container vpr-123456 vpr-100c70e3",
  button: "button vpr-2a9e0b7 vpr-100c70e3",
};

export function MyComponent() {
  const [toggle, setToggle] = useState(false);

  return (
    <div
      className={styles.container}
      style={{ "--vcp-e43df11": toggle ? "green" : undefined }}
    >
      <p>Hello VaporCSS</p>
      <button
        onClick={() => setToggle((prev) => !prev)}
        className={styles.button}
      >
        Click me
      </button>
    </div>
  );
}
```

Generated CSS output (`vapor.css`):

```css
.vpr-123456 {
  background: var(--vcp-e43df11, red);
}
.vpr-100c70e3 {
  color: white;
}
.vpr-2a9e0b7 {
  background: indigo;
}
```

### CUBE CSS Themes & Keyframes

Organize design tokens, `composition` layouts, `block` components, and scoped `keyframes` into predictable CSS `@layer` blocks with `defineTheme` and `defineKeyframes`:

```tsx
import { defineKeyframes, defineStyles, defineTheme } from "vaporcss";

const fadeIn = defineKeyframes({
  from: { opacity: 0 },
  to: { opacity: 1 },
});

const uiTheme = defineTheme({
  variables: {
    color: {
      surface: "#111827",
      text: "#f9fafb",
    },
  },
  composition: {
    stack: { display: "flex", flexDirection: "column", gap: "1rem" },
  },
});

const styles = defineStyles({
  card: {
    background: uiTheme.color.surface,
    color: uiTheme.color.text,
    animation: `${fadeIn} 200ms ease-out`,
  },
});
```

### Global Styles

Define unscoped CSS rules, resets, and `@font-face` declarations with `defineGlobalStyles`:

```tsx
import { defineGlobalStyles } from "vaporcss";

defineGlobalStyles({
  ":root": {
    "--font-sans": "system-ui, sans-serif",
  },
  "html, body": {
    margin: 0,
    fontFamily: "var(--font-sans)",
  },
  "@font-face": {
    fontFamily: "'Inter'",
    src: "url('/fonts/inter.woff2') format('woff2')",
    fontDisplay: "swap",
  },
});
```

At build time, VaporCSS removes the `defineGlobalStyles` call and writes the unscoped rules directly into `vapor.css`:

```css
@layer global {
  :root {
    --font-sans: system-ui, sans-serif;
  }
  html,
  body {
    margin: 0;
    font-family: var(--font-sans);
  }
}
@font-face {
  font-family: "Inter";
  src: url("/fonts/inter.woff2") format("woff2");
  font-display: swap;
}
```

## Configuration

All `@vaporcss/plugin/<target>` plugins accept `VaporPluginOptions`:

```ts
import vapor from "@vaporcss/plugin/vite";

vapor({
  env: "production",
  classPrefix: "vpr-",
  varPrefix: "vcp-",
  themeVarPrefix: "vth-",
  includeClassNames: false,
  fileName: "vapor.css",
});
```

| Option              | Default                      | Description                                                                                                 |
| ------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `env`               | `NODE_ENV` or `"production"` | Sets the build environment in module metadata.                                                              |
| `classPrefix`       | `"vpr-"`                     | Sets the prefix for generated atomic class names.                                                           |
| `varPrefix`         | `"vcp-"`                     | Sets the prefix for generated CSS custom properties.                                                        |
| `themeVarPrefix`    | `varPrefix` or `"vth-"`      | Sets the prefix for generated theme CSS custom properties.                                                  |
| `includeClassNames` | `env !== "production"`       | Includes original style keys (such as `"container"`) in compiled class strings.                             |
| `fileName`          | `"vapor.css"`                | Sets the emitted CSS asset file name in Vite and Rollup.                                                    |
| `lightningcss`      | `false`                      | Post-processes `vapor.css` with `lightningcss` in production builds (`boolean` or `{ minify?, targets? }`). |

## Development

Run workspace commands from the repository root with `pnpm`:

```bash
pnpm install
pnpm build
pnpm test
pnpm lint
```

To run the documentation site and interactive playground locally:

```bash
pnpm --filter docs dev
```

## Contributing

Contributions are welcome! Read [CONTRIBUTING.md](./CONTRIBUTING.md) and our [AI Policy](./AI_POLICY.md) before opening an issue or pull request.
