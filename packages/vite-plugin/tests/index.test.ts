import { describe, it, expect } from "vitest";
import { build } from "vite";
import path from "node:path";
import VaporCSSPlugin from "../src/index";

async function runVaporCSS(entry?: string) {
  const root = path.resolve(__dirname, "fixtures");
  const result = await build({
    root,
    logLevel: "silent",
    esbuild: {
      jsx: "transform",
      jsxFactory: "h",
    },
    plugins: [VaporCSSPlugin()],
    build: {
      write: false,
      rollupOptions: entry
        ? {
            input: path.resolve(root, entry),
            preserveEntrySignatures: "strict",
          }
        : undefined,
    },
  });

  const outputs = Array.isArray(result) ? result : [result];
  let css = "";
  let js = "";
  let html = "";

  for (const output of outputs) {
    if (!("output" in output)) continue;
    for (const chunkOrAsset of output.output) {
      if (chunkOrAsset.fileName === "vapor.css" && chunkOrAsset.type === "asset") {
        css = String(chunkOrAsset.source);
      } else if (chunkOrAsset.type === "chunk" && chunkOrAsset.isEntry) {
        js = chunkOrAsset.code;
      } else if (
        chunkOrAsset.fileName === "index.html" &&
        chunkOrAsset.type === "asset"
      ) {
        html = String(chunkOrAsset.source);
      }
    }
  }

  return { css, js, html };
}

describe("vite-plugin", () => {
  it("should transform vaporcss and emit vapor.css with stylesheet link", async () => {
    const { css, html } = await runVaporCSS();

    expect(css).toContain(".vpr-629cc13{background:red;}");
    expect(css).toContain(".vpr-100c70e3{color:white;}");
    expect(css).toContain(".vpr-2a9e0b7{background:indigo;}");
    expect(html).toContain('rel="stylesheet"');
    expect(html).toContain('href="/vapor.css"');
  });

  it("should deduplicate shared css definitions across multiple calls", async () => {
    const { css, js } = await runVaporCSS("multiple-calls.js");

    expect(css).toBe(
      [
        ".vpr-629cc13{background:red;}",
        ".vpr-100c70e3{color:white;}",
        ".vpr-2a9e0b7{background:indigo;}",
        ".vpr-a2a26b3{background:blue;}",
        ".vpr-c3a1782{color:red;}",
      ].join("\n")
    );
    expect(js).toContain("vpr-629cc13");
    expect(js).toContain("vpr-a2a26b3");
  });

  it("should transform TypeScript (.ts) fixtures", async () => {
    const { css, js } = await runVaporCSS("index.ts");

    expect(css).toContain(".vpr-629cc13{background:red;}");
    expect(css).toContain(".vpr-100c70e3{color:white;}");
    expect(css).toContain(".vpr-2a9e0b7{background:indigo;}");
    expect(js).toContain("container vpr-629cc13 vpr-100c70e3");
    expect(js).toContain("button vpr-2a9e0b7 vpr-100c70e3");
  });

  it("should transform TSX (.tsx) fixtures", async () => {
    const { css, js } = await runVaporCSS("component.tsx");

    expect(css).toContain(".vpr-a2a26b3{background:blue;}");
    expect(css).toContain(".vpr-100c70e3{color:white;}");
    expect(js).toContain("container vpr-a2a26b3 vpr-100c70e3");
  });
});
