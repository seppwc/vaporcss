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

- **Zero runtime overhead**: Macro calls (`defineStyles`, `defineVar`, `defineTheme`, `defineKeyframes`, `defineGlobalStyles`) evaporate during the build.
- **Full TypeScript & `csstype` safety**: Validate CSS properties, pseudo-classes, `@media` queries, and theme tokens in your editor.
- **Framework and bundler agnostic**: Works with React, Vue, Preact, Solid, Svelte, or vanilla TypeScript via `@vaporcss/plugin` (`vite`, `rollup`, `rolldown`, `esbuild`, `webpack`, `rspack`, `babel`).
- **Small, predictable CSS output**: Deduplicates repeated declarations, sorts rules deterministically, prunes unused CSS, and supports `lightningcss` post-processing.

Requires **Node.js `>=20`** and (if using TypeScript) **TypeScript `>=5.4`**.

#### `defineStyles`

```tsx
import { defineStyles } from "vaporcss";

const styles = defineStyles({
  container: {
    background: "#232322",
    color: "white",
  },
  button: {
    background: "indigo",
    color: "white",
  },
});

function MyComponent() {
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
  container: "container vpr-251079d4 vpr-100c70e3",
  button: "button vpr-2a9e0b7 vpr-100c70e3",
};

function MyComponent() {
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
.vpr-2a9e0b7 {
  background: indigo;
}
```

#### `defineVar`

```tsx
import { defineStyles, defineVar } from "vaporcss";

const textColor = defineVar("white");

const styles = defineStyles({
  container: {
    background: "#232322",
    color: textColor,
  },
  button: {
    background: "indigo",
    color: textColor,
  },
});

function MyComponent() {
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
  container: "container vpr-251079d4 vpr-e43df11",
  button: "button vpr-2a9e0b7 vpr-e43df11",
};

function MyComponent() {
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
.vpr-e43df11 {
  color: var(--vcp-e43df11, white);
}
.vpr-2a9e0b7 {
  background: indigo;
}
```

#### `defineVariant`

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
```

#### `defineGlobalStyles`

```tsx
import { defineGlobalStyles } from "vaporcss";

defineGlobalStyles({
  ":root": {
    "--font-sans": "system-ui, sans-serif",
  },
  body: {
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
