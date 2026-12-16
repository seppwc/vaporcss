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
  let css: string | undefined;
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
  it("emits vapor.css and injects stylesheet link into index.html", async () => {
    const { css, html } = await runVaporCSS();

    expect(css).toBe(
      [
        ".vpr-629cc13{background:red;}",
        ".vpr-100c70e3{color:white;}",
        ".vpr-2a9e0b7{background:indigo;}",
      ].join("\n")
    );
    expect(html).toContain('rel="stylesheet"');
    expect(html).toContain('href="/vapor.css"');
  });

  it("deduplicates shared CSS definitions across multiple calls in a bundle", async () => {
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

  it("serves virtual CSS through the serve-mode plugin hooks", async () => {
    const plugins = VaporCSSPlugin();
    const transformPlugin = plugins.find(
      (p) => p.name === "vaporcss:global:transform"
    )!;
    const servePlugin = plugins.find((p) => p.name === "vaporcss:global:serve")!;

    const resolvedId = invokeHook<string>(transformPlugin.resolveId, "vapor.css");
    await invokeHook(
      transformPlugin.transform,
      `import { defineStyles } from "vaporcss";
       export const styles = defineStyles({ box: { color: "red" } });`,
      "/src/box.ts"
    );
    const served = invokeHook(servePlugin.load, resolvedId);

    expect(resolvedId).toBe("\0virtual:vapor-dev.css");
    expect(served).toEqual({
      code: ".vpr-c3a1782{color:red;}",
      map: { mappings: "" },
    });
  });

  it("omits vapor.css asset when built modules contain no vaporcss styles", async () => {
    const plugins = VaporCSSPlugin();
    const buildPlugin = plugins.find((p) => p.name === "vaporcss:global:build")!;
    const emitted: unknown[] = [];

    invokeHookWithContext(buildPlugin.generateBundle, {
      emitFile: (file: unknown) => emitted.push(file),
    });

    expect(emitted).toEqual([]);
  });

  it("post-processes vapor.css with lightningcss when enabled", async () => {
    const root = path.resolve(__dirname, "fixtures");
    const result = await build({
      root,
      logLevel: "silent",
      esbuild: { jsx: "transform", jsxFactory: "h" },
      plugins: [VaporCSSPlugin({ lightningcss: true })],
      build: { write: false },
    });

    const outputs = Array.isArray(result) ? result : [result];
    const asset = outputs
      .flatMap((o) => ("output" in o ? o.output : []))
      .find((item) => item.fileName === "vapor.css" && item.type === "asset");

    expect(asset && asset.type === "asset" ? String(asset.source) : "").toBe(
      ".vpr-629cc13{background:red}.vpr-100c70e3{color:#fff}.vpr-2a9e0b7{background:indigo}"
    );
  });

  function invokeHook<T = unknown>(
    hook: unknown,
    ...args: unknown[]
  ): T {
    const fn =
      typeof hook === "function"
        ? hook
        : (hook as { handler: (...a: unknown[]) => T }).handler;
    return fn(...args) as T;
  }

  function invokeHookWithContext(
    hook: unknown,
    ctx: unknown,
    ...args: unknown[]
  ): unknown {
    const fn =
      typeof hook === "function"
        ? hook
        : (hook as { handler: (...a: unknown[]) => unknown }).handler;
    return fn.apply(ctx, args);
  }
});
