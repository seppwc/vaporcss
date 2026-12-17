import { describe, it, expect } from "vitest";
import { AdapterRegistry } from "../src/adapter-registry";
import { RollupAdapter } from "../src/bundlers/rollup/rollup.adapter";
import vitePlugin from "../src/bundlers/vite";
import rollupPlugin from "../src/bundlers/rollup";
import rolldownPlugin from "../src/bundlers/rolldown";
import webpackPlugin from "../src/bundlers/webpack";
import rspackPlugin from "../src/bundlers/rspack";
import esbuildPlugin from "../src/bundlers/esbuild";
import { VaporContext } from "../src/core/context";
import { CssEmitter, type AssetEmitContext } from "../src/core/css-emitter";
import type { HookProvider } from "../src/core/hook-provider";
import type { Renderer } from "../src/core/renderer";
import { RuleStore } from "../src/core/rule-store";
import { Transformer } from "../src/core/transformer";

describe("Composition and Registry", () => {
  it("resolves rolldown to RollupAdapter and throws on unsupported bundlers", () => {
    expect(AdapterRegistry.resolve("rolldown")).toBe(RollupAdapter);
    expect(() => AdapterRegistry.resolve("farm")).toThrow(
      'vaporcss: unsupported bundler "farm"'
    );
  });

  it("emits a CSS asset when CssEmitter renderer returns CSS", () => {
    const emitted: Array<{ type: "asset"; fileName: string; source: string }> =
      [];
    const emitter = new CssEmitter(
      { render: () => ".vpr-a{color:red;}" },
      "custom.css"
    );
    const emitContext: AssetEmitContext = {
      emitFile: (file) => {
        emitted.push(file);
      },
    };

    emitter.handler().call(emitContext, {}, {});

    expect(emitted).toEqual([
      { type: "asset", fileName: "custom.css", source: ".vpr-a{color:red;}" },
    ]);
  });

  it("skips emitting when CssEmitter renderer returns null", () => {
    const emitted: unknown[] = [];
    const emitter = new CssEmitter({ render: () => null }, "vapor.css");
    const emitContext: AssetEmitContext = {
      emitFile: (file) => {
        emitted.push(file);
      },
    };

    emitter.handler().call(emitContext, {}, {});

    expect(emitted).toEqual([]);
  });

  it("composes RollupAdapter hooks with injected emitter and restorer", () => {
    const emitter = new CssEmitter({ render: () => ".a{}" }, "vapor.css");
    const restorer: HookProvider = {
      hooks: () => [{ name: "fake-restorer" }],
    };
    const adapter = new RollupAdapter(emitter, restorer);

    const hooks = adapter.hooks();

    expect(hooks).toHaveLength(2);
    expect(hooks[0]!.name).toBe("vaporcss:rollup");
    expect(hooks[0]!.rollup?.generateBundle).toBeTypeOf("function");
    expect(hooks[0]!.rolldown?.generateBundle).toBeTypeOf("function");
    expect(hooks[1]).toEqual({ name: "fake-restorer" });
  });

  it("transforms vapor modules with Transformer using a hand-built VaporContext", async () => {
    const ruleStore = new RuleStore();
    const stubRenderer: Renderer = { render: () => null };
    const ctx = new VaporContext({}, "vapor.css", ruleStore, stubRenderer);
    const transformer = new Transformer(ctx);
    const [plugin] = transformer.hooks();

    const result = await (
      plugin!.transform as (
        code: string,
        id: string
      ) => Promise<{ code: string } | null>
    )(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      "/src/box.ts"
    );

    expect(result?.code).toContain("vpr-c3a1782");
    expect(ruleStore.compile()).toBe(".vpr-c3a1782{color:red;}");
  });

  it.each([
    { name: "vite", factory: vitePlugin },
    { name: "rollup", factory: rollupPlugin },
    { name: "rolldown", factory: rolldownPlugin },
    { name: "webpack", factory: webpackPlugin },
    { name: "rspack", factory: rspackPlugin },
    { name: "esbuild", factory: esbuildPlugin },
  ])("smoke test: $name entry returns a plugin", ({ factory }) => {
    const plugin = factory();

    expect(plugin).toBeTruthy();
  });
});
