import { describe, it, expect } from "vitest";
import { RollupVaporAdapter } from "../src/adapter/rollup-vapor-adapter";

describe("RollupVaporAdapter", () => {
  it("collects transformed rules and emits compiled CSS on generateBundle", async () => {
    const adapter = new RollupVaporAdapter();
    adapter.onBuildStart();

    await adapter.onTransform(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      "/src/box.ts"
    );
    const css = adapter.onGenerateBundle();

    expect(css).toBe(".vpr-c3a1782{color:red;}");
  });

  it("returns null on transform when module does not import vaporcss", async () => {
    const adapter = new RollupVaporAdapter();
    adapter.onBuildStart();

    const result = await adapter.onTransform(
      `export const x = 1;`,
      "/src/plain.ts"
    );

    expect(result).toBeNull();
    expect(adapter.onGenerateBundle()).toBeNull();
  });

  it("replaces previous rules when the same module id is re-transformed", async () => {
    const adapter = new RollupVaporAdapter();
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
    const adapter = new RollupVaporAdapter();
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
    const adapter = new RollupVaporAdapter();
    adapter.onBuildStart();

    adapter.onShouldTransformCachedModule("/src/a.ts", undefined);
    adapter.onShouldTransformCachedModule("/src/b.ts", { other: true });

    expect(adapter.onGenerateBundle()).toBeNull();
  });

  it("resets collected rules on buildStart", async () => {
    const adapter = new RollupVaporAdapter();
    await adapter.onTransform(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      "/src/box.ts"
    );

    adapter.onBuildStart();
    const css = adapter.onGenerateBundle();

    expect(css).toBeNull();
  });

  it("prunes unused CSS rules when bundle chunks are passed to onGenerateBundle", async () => {
    const adapter = new RollupVaporAdapter();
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
    const adapter = new RollupVaporAdapter();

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
});
