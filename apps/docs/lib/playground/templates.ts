export type PlaygroundFramework = "react" | "vue" | "ts";

export interface FrameworkTemplate {
  id: PlaygroundFramework;
  label: string;
  filename: string;
  code: string;
}

export const FRAMEWORK_TEMPLATES: Record<
  PlaygroundFramework,
  FrameworkTemplate
> = {
  react: {
    id: "react",
    label: "React",
    filename: "App.tsx",
    code: `import { useState } from "react";
import { defineStyles } from "vaporcss";

const styles = defineStyles({
  card: {
    padding: "24px",
    borderRadius: "12px",
    backgroundColor: "#171717",
    color: "#f3f4f6",
    fontFamily: "system-ui, -apple-system, sans-serif",
    border: "1px solid #262626",
    maxWidth: "420px",
  },
  badge: {
    display: "inline-block",
    padding: "4px 10px",
    borderRadius: "9999px",
    backgroundColor: "rgba(56, 189, 248, 0.15)",
    color: "#38bdf8",
    fontSize: "12px",
    fontWeight: 600,
    marginBottom: "12px",
  },
  title: {
    margin: "0 0 8px 0",
    fontSize: "20px",
    fontWeight: 700,
  },
  description: {
    margin: "0 0 16px 0",
    fontSize: "14px",
    color: "#94a3b8",
    lineHeight: 1.5,
  },
  button: {
    padding: "8px 16px",
    borderRadius: "8px",
    backgroundColor: "#38bdf8",
    color: "#0f172a",
    fontWeight: 600,
    fontSize: "14px",
    border: "none",
    cursor: "pointer",
    transition: "background-color 150ms ease, transform 100ms ease",
    "&:hover": {
      backgroundColor: "#7dd3fc",
    },
    "&:active": {
      transform: "scale(0.97)",
    },
  },
});

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <div className={styles.card}>
      <span className={styles.badge}>React + VaporCSS</span>
      <h2 className={styles.title}>Atomic CSS in TypeScript</h2>
      <p className={styles.description}>
        Edit the styles on the left to see the preview and atomic CSS update
        live.
      </p>
      <button className={styles.button} onClick={() => setCount(count + 1)}>
        Clicked {count} {count === 1 ? "time" : "times"}
      </button>
    </div>
  );
}
`,
  },
  vue: {
    id: "vue",
    label: "Vue",
    filename: "App.vue",
    code: `<script setup lang="ts">
import { ref } from "vue";
import { defineStyles } from "vaporcss";

const count = ref(0);

const styles = defineStyles({
  card: {
    padding: "24px",
    borderRadius: "12px",
    backgroundColor: "#171717",
    color: "#f3f4f6",
    fontFamily: "system-ui, -apple-system, sans-serif",
    border: "1px solid #262626",
    maxWidth: "420px",
  },
  badge: {
    display: "inline-block",
    padding: "4px 10px",
    borderRadius: "9999px",
    backgroundColor: "rgba(52, 211, 153, 0.15)",
    color: "#34d399",
    fontSize: "12px",
    fontWeight: 600,
    marginBottom: "12px",
  },
  title: {
    margin: "0 0 8px 0",
    fontSize: "20px",
    fontWeight: 700,
  },
  description: {
    margin: "0 0 16px 0",
    fontSize: "14px",
    color: "#94a3b8",
    lineHeight: 1.5,
  },
  button: {
    padding: "8px 16px",
    borderRadius: "8px",
    backgroundColor: "#34d399",
    color: "#052e16",
    fontWeight: 600,
    fontSize: "14px",
    border: "none",
    cursor: "pointer",
    transition: "background-color 150ms ease, transform 100ms ease",
    "&:hover": {
      backgroundColor: "#6ee7b7",
    },
    "&:active": {
      transform: "scale(0.97)",
    },
  },
});
</script>

<template>
  <div :class="styles.card">
    <span :class="styles.badge">Vue + VaporCSS</span>
    <h2 :class="styles.title">Atomic CSS in Vue SFC</h2>
    <p :class="styles.description">
      Edit the script or template to see the live Vue preview update.
    </p>
    <button :class="styles.button" @click="count++">
      Clicked {{ count }} {{ count === 1 ? "time" : "times" }}
    </button>
  </div>
</template>
`,
  },
  ts: {
    id: "ts",
    label: "JS / TS",
    filename: "index.ts",
    code: `import { defineStyles } from "vaporcss";

const styles = defineStyles({
  card: {
    padding: "24px",
    borderRadius: "12px",
    backgroundColor: "#171717",
    color: "#f3f4f6",
    fontFamily: "system-ui, -apple-system, sans-serif",
    border: "1px solid #262626",
    maxWidth: "420px",
  },
  badge: {
    display: "inline-block",
    padding: "4px 10px",
    borderRadius: "9999px",
    backgroundColor: "rgba(251, 191, 36, 0.15)",
    color: "#fbbf24",
    fontSize: "12px",
    fontWeight: 600,
    marginBottom: "12px",
  },
  title: {
    margin: "0 0 8px 0",
    fontSize: "20px",
    fontWeight: 700,
  },
  description: {
    margin: "0 0 16px 0",
    fontSize: "14px",
    color: "#94a3b8",
    lineHeight: 1.5,
  },
  button: {
    padding: "8px 16px",
    borderRadius: "8px",
    backgroundColor: "#fbbf24",
    color: "#451a03",
    fontWeight: 600,
    fontSize: "14px",
    border: "none",
    cursor: "pointer",
    transition: "background-color 150ms ease, transform 100ms ease",
    "&:hover": {
      backgroundColor: "#fcd34d",
    },
    "&:active": {
      transform: "scale(0.97)",
    },
  },
});

export function render(root: HTMLElement) {
  let count = 0;

  root.innerHTML = \`
    <div class="\${styles.card}">
      <span class="\${styles.badge}">Vanilla TS + VaporCSS</span>
      <h2 class="\${styles.title}">Zero-Runtime Atomic CSS</h2>
      <p class="\${styles.description}">
        Use defineStyles in plain JavaScript or TypeScript without a framework.
      </p>
      <button id="counter-btn" class="\${styles.button}">
        Clicked 0 times
      </button>
    </div>
  \`;

  const button = root.querySelector<HTMLButtonElement>("#counter-btn");
  button?.addEventListener("click", () => {
    count += 1;
    button.textContent = \`Clicked \${count} \${count === 1 ? "time" : "times"}\`;
  });
}
`,
  },
};

export const FRAMEWORK_ORDER: PlaygroundFramework[] = ["react", "vue", "ts"];
