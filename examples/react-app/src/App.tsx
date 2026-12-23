import { useState } from "react";
import { defineKeyframes, defineStyles, defineTheme } from "vaporcss";
import { VaporLogo } from "./VaporLogo";
import "./tokens";

const theme = defineTheme({
  variables: {
    colors: {
      accent: "#4791ff",
      cyan: "#23cbcb",
      cardBg: "#111827",
      cardBorder: "#1e293b",
      muted: "#94a3b8",
    },
  },
});

const pulse = defineKeyframes({
  "0%": { opacity: 0.7 },
  "100%": { opacity: 1 },
});

const styles = defineStyles({
  page: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
    textAlign: "center",
  },
  logo: {
    width: "320px",
    maxWidth: "100%",
    height: "auto",
    marginBottom: "12px",
    animationName: pulse,
    animationDuration: "2.4s",
    animationDirection: "alternate",
    animationIterationCount: "infinite",
  },
  tagline: {
    margin: "0 0 32px",
    fontSize: "1.1rem",
    color: theme.colors.muted,
  },
  card: {
    backgroundColor: theme.colors.cardBg,
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: theme.colors.cardBorder,
    borderRadius: "12px",
    padding: "24px",
    width: "100%",
    maxWidth: "440px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "16px",
  },
  button: {
    padding: "10px 20px",
    fontSize: "1rem",
    fontWeight: 600,
    color: "#0b1120",
    backgroundColor: theme.colors.cyan,
    borderWidth: "0",
    borderRadius: "8px",
    cursor: "pointer",
  },
  hint: {
    margin: 0,
    fontSize: "0.9rem",
    color: theme.colors.muted,
  },
  footer: {
    marginTop: "28px",
    fontSize: "0.85rem",
    color: theme.colors.muted,
  },
});

export const unusedStyles = defineStyles({
  ghost: {
    color: "#ef4444",
  },
});

export function App() {
  const [count, setCount] = useState(0);

  return (
    <main className={styles.page}>
      <VaporLogo className={styles.logo} />
      <p className={styles.tagline}>
        Zero-runtime atomic CSS-in-JS compiled at build time
      </p>

      <div className={styles.card}>
        <button
          type="button"
          className={styles.button}
          onClick={() => setCount(current => current + 1)}
        >
          count is {count}
        </button>
        <p className={styles.hint}>
          Edit <code>src/App.tsx</code> and save to test HMR
        </p>
      </div>

      <p className={styles.footer}>
        Bundled with Vite, Rollup, Rolldown, esbuild, Webpack, Rspack, or Babel
      </p>
    </main>
  );
}
