import { describe, it, expect, vi } from "vitest";
import { ViteVaporAdapter } from "../src/adapter/vite-vapor-adapter";

describe("ViteVaporAdapter", () => {
  it.each(["vapor.css", "virtual:vapor-dev.css"])(
    "resolves %s to the internal virtual CSS id",
    (id) => {
      const adapter = new ViteVaporAdapter();

      expect(adapter.onResolveId(id)).toBe("\0virtual:vapor-dev.css");
    }
  );

  it("returns undefined for unrelated module ids in onResolveId and onLoad", () => {
    const adapter = new ViteVaporAdapter();

    expect(adapter.onResolveId("other.css")).toBeUndefined();
    expect(adapter.onLoad("other.css")).toBeUndefined();
  });

  it("serves compiled CSS on load after transforming modules", async () => {
    const adapter = new ViteVaporAdapter();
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

  it("emits compiled CSS on generateBundle and returns null when empty", async () => {
    const adapter = new ViteVaporAdapter();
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
    const adapter = new ViteVaporAdapter();
    const virtualMod = { id: "\0virtual:vapor-dev.css" };
    const invalidateModule = vi.fn();
    const getModuleById = vi.fn().mockReturnValue(virtualMod);
    adapter.onConfigureServer({
      moduleGraph: { getModuleById, invalidateModule },
    } as any);

    await adapter.onTransform(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "blue" } });`,
      "/src/box.ts"
    );

    expect(getModuleById).toHaveBeenCalledWith("\0virtual:vapor-dev.css");
    expect(invalidateModule).toHaveBeenCalledWith(virtualMod);
  });

  it("does not invalidate moduleGraph when module has no vaporcss import or virtual module is unloaded", async () => {
    const adapter = new ViteVaporAdapter();
    const invalidateModule = vi.fn();
    const getModuleById = vi.fn().mockReturnValue(undefined);
    adapter.onConfigureServer({
      moduleGraph: { getModuleById, invalidateModule },
    } as any);

    const noVapor = await adapter.onTransform(
      `export const x = 1;`,
      "/src/plain.ts"
    );
    await adapter.onTransform(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "blue" } });`,
      "/src/box.ts"
    );

    expect(noVapor).toBeNull();
    expect(invalidateModule).not.toHaveBeenCalled();
  });
});
