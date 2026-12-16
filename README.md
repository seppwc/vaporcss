<img style="display:flex; margin: 0 auto 0;" src="/.github/logo.svg" onerror="this.style.display = 'none';">

<h5 style="margin:0 auto 0; text-align:center; text-wrap: pretty">A Type-Safe CSS-in-JS Solution That Compiles to Atomic CSS Classes</h5>

<h1 style="text-align:center; width: 100%; color: #EE4B2B;">THIS PROJECT IS IN PRE-RELEASE: USE AT YOUR OWN RISK.</h1>

VaporCSS is a zero-runtime, type-safe, framework-agnostic CSS-in-JS compiler. At build time, VaporCSS replaces style calls with plain class-name strings and generates a deduplicated atomic CSS stylesheet.

## Installation

Install `vaporcss` and the plugin for your build tool as development dependencies:

```bash
npm install -D vaporcss <PLUGIN>
# or
yarn add -D vaporcss <PLUGIN>
# or
pnpm add -D vaporcss <PLUGIN>
```

Available plugins:

- `@vaporcss/babel-plugin`
- `@vaporcss/vite-plugin`
- `@vaporcss/rollup-plugin`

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
.vpr-251079d4{background:#232322;}
.vpr-100c70e3{color:white;}
.vpr-5d576aa2:hover{background:#333332;}
@media (min-width: 768px){.vpr-4d171c26{color:whitesmoke;}}
.vpr-2a9e0b7{background:indigo;}
```

### CSS Variables

Define CSS custom properties with `defineVar`:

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
.vpr-123456{background:var(--vcp-e43df11,red);}
.vpr-100c70e3{color:white;}
.vpr-2a9e0b7{background:indigo;}
```

### Global Styles *(Unreleased)*

> Available on `feat/7-define-global-styles` (planned for `0.2.0`); not yet included in `0.1.1`.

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
:root{--font-sans:system-ui, sans-serif;}
html, body{margin:0;font-family:var(--font-sans);}
@font-face{font-family:'Inter';src:url('/fonts/inter.woff2') format('woff2');font-display:swap;}
```

## Configuration

All plugins (`@vaporcss/babel-plugin`, `@vaporcss/vite-plugin`, and `@vaporcss/rollup-plugin`) accept `VaporPluginOptions`:

```ts
VaporVitePlugin({
  env: "production",
  classPrefix: "vpr-",
  varPrefix: "vcp-",
  themeVarPrefix: "vth-",
  includeClassNames: false,
  fileName: "vapor.css",
});
```

| Option | Default | Description |
| --- | --- | --- |
| `env` | `NODE_ENV` or `"production"` | Sets the build environment in module metadata. |
| `classPrefix` | `"vpr-"` | Sets the prefix for generated atomic class names. |
| `varPrefix` | `"vcp-"` | Sets the prefix for generated CSS custom properties. |
| `themeVarPrefix` | `varPrefix` or `"vth-"` | Sets the prefix for generated theme CSS custom properties. |
| `includeClassNames` | `env !== "production"` | Includes original style keys (such as `"container"`) in compiled class strings. |
| `fileName` | `"vapor.css"` | Sets the emitted CSS asset file name in Vite and Rollup. |
| `lightningcss` *(Unreleased)* | `false` | Post-processes `vapor.css` with `lightningcss` in production builds (`boolean` or `{ minify?, targets? }`). |

## Development

Run workspace commands from the repository root with `pnpm`:

```bash
pnpm install
pnpm build
pnpm test
pnpm lint
```
