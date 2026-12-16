import { describe, expect, it } from "vitest";
import { formatPlaygroundCode } from "./formatter";
import { FRAMEWORK_TEMPLATES } from "./templates";
import { getTypeScriptEnv } from "./ts-language-service";

describe("formatPlaygroundCode", () => {
  it("formats messy React TSX code with Prettier", async () => {
    const messy = `import {defineStyles} from 'vaporcss';\nconst styles=defineStyles({card:{padding:'12px'}});\nexport default function App(){return <div className={styles.card}>Hi</div>}`;

    const formatted = await formatPlaygroundCode("react", messy);

    expect(formatted).toContain(`import { defineStyles } from "vaporcss";`);
    expect(formatted).toContain(`export default function App() {`);
  });

  it("formats Vue SFC code with Prettier", async () => {
    const messy = `<script setup lang="ts">\nconst count=1\n</script>\n<template><div>{{count}}</div></template>`;

    const formatted = await formatPlaygroundCode("vue", messy);

    expect(formatted).toContain(`const count = 1;`);
    expect(formatted).toContain(`<template>`);
  });

  it("formats TypeScript code with Prettier", async () => {
    const messy = `export function render(root:HTMLElement){root.innerHTML='hi'}`;

    const formatted = await formatPlaygroundCode("ts", messy);

    expect(formatted).toContain(`export function render(root: HTMLElement) {`);
  });
});

describe("getTypeScriptEnv", () => {
  it("type-checks the default React template without semantic diagnostics", () => {
    const env = getTypeScriptEnv();
    env.updateFile("/App.tsx", FRAMEWORK_TEMPLATES.react.code);

    const diagnostics = env.languageService.getSemanticDiagnostics("/App.tsx");

    expect(diagnostics.map((d) => d.messageText)).toEqual([]);
  });

  it("provides vaporcss completions inside defineStyles", () => {
    const env = getTypeScriptEnv();
    const code = `import { defineStyles } from "vaporcss";\nconst s = defineStyles({ card: { back } });`;
    env.updateFile("/index.ts", code);

    const completions = env.languageService.getCompletionsAtPosition(
      "/index.ts",
      code.indexOf("back") + 4,
      undefined
    );

    expect(completions?.entries.some((e) => e.name === "backgroundColor")).toBe(
      true
    );
  });
});
