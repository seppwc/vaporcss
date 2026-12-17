import { describe, it, expect } from "vitest";
import type { ViteDevServer } from "vite";
import { VaporBundlerAdapter } from "../src/domain/bundler/vapor-bundler.adapter";

describe("VaporBundlerAdapter", () => {
  it.each(["vapor.css", "virtual:vapor-dev.css"])(
    "resolves %s to the internal virtual CSS id",
    (id) => {
      const adapter = new VaporBundlerAdapter();

      expect(adapter.onResolveId(id)).toBe("\0virtual:vapor-dev.css");
    }
  );

  it("returns undefined for unrelated module ids in onResolveId and onLoad", () => {
    const adapter = new VaporBundlerAdapter();

    expect(adapter.onResolveId("other.css")).toBeUndefined();
    expect(adapter.onLoad("other.css")).toBeUndefined();
  });

  it("serves compiled CSS on load after transforming modules", async () => {
    const adapter = new VaporBundlerAdapter();
    adapter.onBuildStart();

    await adapter.onTransform(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      "/src/box.ts"
    );
    const loaded = adapter.onLoad("\0virtual:vapor-dev.css");

    expect(loaded).toEqual({
      code: ".vpr-c3a1782{color:red;}",
      map: { mappings: "" },
    });
  });

  it("returns null on transform when module does not import vaporcss", async () => {
    const adapter = new VaporBundlerAdapter();
    adapter.onBuildStart();

    const result = await adapter.onTransform(
      `export const x = 1;`,
      "/src/plain.ts"
    );

    expect(result).toBeNull();
    expect(adapter.onGenerateBundle()).toBeNull();
  });

  it("replaces previous rules when the same module id is re-transformed", async () => {
    const adapter = new VaporBundlerAdapter();
    adapter.onBuildStart();
    await adapter.onTransform(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      "/src/box.ts"
    );

    await adapter.onTransform(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "blue" } });`,
      "/src/box.ts"
    );
    const css = adapter.onGenerateBundle();

    expect(css).toBe(".vpr-88f97a7{color:blue;}");
  });

  it("restores cached module rules on shouldTransformCachedModule", () => {
    const adapter = new VaporBundlerAdapter();
    adapter.onBuildStart();
    const cachedMeta = {
      vaporcss: {
        rules: [["vpr-c3a1782", ".vpr-c3a1782{color:red;}"]],
      },
    };

    adapter.onShouldTransformCachedModule("/src/cached.ts", cachedMeta);
    const css = adapter.onGenerateBundle();

    expect(css).toBe(".vpr-c3a1782{color:red;}");
  });

  it("ignores cached modules without vaporcss metadata", () => {
    const adapter = new VaporBundlerAdapter();
    adapter.onBuildStart();

    adapter.onShouldTransformCachedModule("/src/a.ts", undefined);
    adapter.onShouldTransformCachedModule("/src/b.ts", { other: true });

    expect(adapter.onGenerateBundle()).toBeNull();
  });

  it("resets collected rules on buildStart", async () => {
    const adapter = new VaporBundlerAdapter();
    await adapter.onTransform(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      "/src/box.ts"
    );

    adapter.onBuildStart();
    const css = adapter.onGenerateBundle();

    expect(css).toBeNull();
  });

  it("emits compiled CSS on generateBundle and returns null when empty", async () => {
    const adapter = new VaporBundlerAdapter();
    adapter.onBuildStart();

    expect(adapter.onGenerateBundle()).toBeNull();

    await adapter.onTransform(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      "/src/box.ts"
    );

    expect(adapter.onGenerateBundle()).toBe(".vpr-c3a1782{color:red;}");
  });

  it("invalidates virtual CSS module in dev server moduleGraph on transform", async () => {
    const adapter = new VaporBundlerAdapter();
    const { server, invalidatedIds } = createFakeDevServer({
      "\0virtual:vapor-dev.css": { id: "\0virtual:vapor-dev.css" },
    });
    adapter.onConfigureServer(server);

    await adapter.onTransform(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "blue" } });`,
      "/src/box.ts"
    );

    expect(invalidatedIds).toEqual(["\0virtual:vapor-dev.css"]);
  });

  it("skips moduleGraph invalidation when module has no vaporcss import", async () => {
    const adapter = new VaporBundlerAdapter();
    const { server, invalidatedIds } = createFakeDevServer({
      "\0virtual:vapor-dev.css": { id: "\0virtual:vapor-dev.css" },
    });
    adapter.onConfigureServer(server);

    const result = await adapter.onTransform(
      `export const x = 1;`,
      "/src/plain.ts"
    );

    expect(result).toBeNull();
    expect(invalidatedIds).toEqual([]);
  });

  it("skips moduleGraph invalidation when virtual CSS module is not loaded", async () => {
    const adapter = new VaporBundlerAdapter();
    const { server, invalidatedIds } = createFakeDevServer({});
    adapter.onConfigureServer(server);

    await adapter.onTransform(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "blue" } });`,
      "/src/box.ts"
    );

    expect(invalidatedIds).toEqual([]);
  });

  it("prunes unused CSS rules when bundle chunks are passed to onGenerateBundle", async () => {
    const adapter = new VaporBundlerAdapter();
    adapter.onBuildStart();

    await adapter.onTransform(
      `import { defineStyles } from "vaporcss";
       export const used = defineStyles({ box: { color: "red" } });
       export const unused = defineStyles({ box: { color: "blue" } });`,
      "/src/styles.ts"
    );

    const css = adapter.onGenerateBundle({
      "index.js": { type: "chunk", code: `const cls = "box vpr-c3a1782";` },
    });

    expect(css).toBe(".vpr-c3a1782{color:red;}");
  });

  it("rejects with a code frame error on unsupported expressions in defineStyles", async () => {
    const adapter = new VaporBundlerAdapter();

    await expect(
      adapter.onTransform(
        `import { defineStyles } from "vaporcss";
         const dynamicColor = getColor();
         export const s = defineStyles({ box: { color: dynamicColor } });`,
        "/src/box.ts"
      )
    ).rejects.toThrow(
      'AstStyleEvaluator: unsupported expression type "Identifier" in defineStyles'
    );
  });

  function createFakeDevServer(
    modulesById: Record<string, { id: string }>
  ): { server: ViteDevServer; invalidatedIds: string[] } {
    const invalidatedIds: string[] = [];
    const server = {
      moduleGraph: {
        getModuleById: (id: string) => modulesById[id],
        invalidateModule: (mod: { id: string }) => {
          invalidatedIds.push(mod.id);
        },
      },
    } as unknown as ViteDevServer;

    return { server, invalidatedIds };
  }
});
