import { describe, it, expect } from "vitest";
import type { ViteDevServer } from "vite";
import { ViteDevCss } from "../src/bundlers/vite/vite-dev-css";
import { CachedModuleRestorer } from "../src/bundlers/rollup/cached-module-restorer";
import { VaporContext } from "../src/core/context";
import { CssRenderer } from "../src/core/css-renderer";
import { RuleStore } from "../src/core/rule-store";
import { Transformer } from "../src/core/transformer";

describe("Bundler Core Collaborators", () => {
  it.each(["vapor.css", "virtual:vapor-dev.css"])(
    "resolves %s to the internal virtual CSS id",
    (id) => {
      const ruleStore = new RuleStore();
      const devCss = new ViteDevCss(ruleStore, "vapor.css");
      const [resolvePlugin] = devCss.hooks();

      const resolveId = resolvePlugin!.resolveId as (
        id: string
      ) => string | undefined;

      expect(resolveId(id)).toBe("\0virtual:vapor-dev.css");
    }
  );

  it("returns undefined for unrelated module ids in resolveId and load", () => {
    const ruleStore = new RuleStore();
    const devCss = new ViteDevCss(ruleStore, "vapor.css");
    const [resolvePlugin, servePlugin] = devCss.hooks();
    const resolveId = resolvePlugin!.resolveId as (
      id: string
    ) => string | undefined;
    const load = servePlugin!.load as (id: string) => unknown;

    expect(resolveId("other.css")).toBeUndefined();
    expect(load("other.css")).toBeUndefined();
  });

  it("serves compiled CSS on load after transforming modules", async () => {
    const { transformer, load } = createHarness();
    const [transformPlugin] = transformer.hooks();

    (transformPlugin!.buildStart as () => void)();
    await (
      transformPlugin!.transform as (
        code: string,
        id: string
      ) => Promise<unknown>
    )(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      "/src/box.ts"
    );

    expect(load("\0virtual:vapor-dev.css")).toEqual({
      code: ".vpr-c3a1782{color:red;}",
      map: { mappings: "" },
    });
  });

  it("returns null on transform when module does not import vaporcss", async () => {
    const { transformer, renderer } = createHarness();
    const [transformPlugin] = transformer.hooks();
    (transformPlugin!.buildStart as () => void)();

    const result = await (
      transformPlugin!.transform as (
        code: string,
        id: string
      ) => Promise<unknown>
    )(`export const x = 1;`, "/src/plain.ts");

    expect(result).toBeNull();
    expect(renderer.render()).toBeNull();
  });

  it("replaces previous rules when the same module id is re-transformed", async () => {
    const { transformer, renderer } = createHarness();
    const [transformPlugin] = transformer.hooks();
    const transform = transformPlugin!.transform as (
      code: string,
      id: string
    ) => Promise<unknown>;
    (transformPlugin!.buildStart as () => void)();

    await transform(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      "/src/box.ts"
    );
    await transform(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "blue" } });`,
      "/src/box.ts"
    );

    expect(renderer.render()).toBe(".vpr-88f97a7{color:blue;}");
  });

  it("restores cached module rules on shouldTransformCachedModule", () => {
    const { ruleStore, renderer } = createHarness();
    const restorer = new CachedModuleRestorer(ruleStore);
    const [restorerPlugin] = restorer.hooks();
    const cachedMeta = {
      vaporcss: {
        rules: [["vpr-c3a1782", ".vpr-c3a1782{color:red;}"]],
      },
    };

    const shouldTransform = restorerPlugin!.rollup!
      .shouldTransformCachedModule as (args: {
      id: string;
      meta: unknown;
    }) => boolean;
    const result = shouldTransform({ id: "/src/cached.ts", meta: cachedMeta });

    expect(result).toBe(false);
    expect(renderer.render()).toBe(".vpr-c3a1782{color:red;}");
  });

  it("ignores cached modules without vaporcss metadata", () => {
    const { ruleStore, renderer } = createHarness();
    const restorer = new CachedModuleRestorer(ruleStore);
    const [restorerPlugin] = restorer.hooks();
    const shouldTransform = restorerPlugin!.rollup!
      .shouldTransformCachedModule as (args: {
      id: string;
      meta: unknown;
    }) => boolean;

    shouldTransform({ id: "/src/a.ts", meta: undefined });
    shouldTransform({ id: "/src/b.ts", meta: { other: true } });

    expect(renderer.render()).toBeNull();
  });

  it("resets collected rules on buildStart", async () => {
    const { transformer, renderer } = createHarness();
    const [transformPlugin] = transformer.hooks();
    await (
      transformPlugin!.transform as (
        code: string,
        id: string
      ) => Promise<unknown>
    )(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      "/src/box.ts"
    );

    (transformPlugin!.buildStart as () => void)();

    expect(renderer.render()).toBeNull();
  });

  it("renders compiled CSS and returns null when empty", async () => {
    const { transformer, renderer } = createHarness();
    const [transformPlugin] = transformer.hooks();
    (transformPlugin!.buildStart as () => void)();

    expect(renderer.render()).toBeNull();

    await (
      transformPlugin!.transform as (
        code: string,
        id: string
      ) => Promise<unknown>
    )(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      "/src/box.ts"
    );

    expect(renderer.render()).toBe(".vpr-c3a1782{color:red;}");
  });

  it("invalidates virtual CSS module in dev server moduleGraph on transform", async () => {
    const { transformer, configureServer } = createHarness();
    const [transformPlugin] = transformer.hooks();
    const { server, invalidatedIds } = createFakeDevServer({
      "\0virtual:vapor-dev.css": { id: "\0virtual:vapor-dev.css" },
    });
    configureServer(server);

    await (
      transformPlugin!.transform as (
        code: string,
        id: string
      ) => Promise<unknown>
    )(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "blue" } });`,
      "/src/box.ts"
    );

    expect(invalidatedIds).toEqual(["\0virtual:vapor-dev.css"]);
  });

  it("skips moduleGraph invalidation when module has no vaporcss import", async () => {
    const { transformer, configureServer } = createHarness();
    const [transformPlugin] = transformer.hooks();
    const { server, invalidatedIds } = createFakeDevServer({
      "\0virtual:vapor-dev.css": { id: "\0virtual:vapor-dev.css" },
    });
    configureServer(server);

    const result = await (
      transformPlugin!.transform as (
        code: string,
        id: string
      ) => Promise<unknown>
    )(`export const x = 1;`, "/src/plain.ts");

    expect(result).toBeNull();
    expect(invalidatedIds).toEqual([]);
  });

  it("skips moduleGraph invalidation when virtual CSS module is not loaded", async () => {
    const { transformer, configureServer } = createHarness();
    const [transformPlugin] = transformer.hooks();
    const { server, invalidatedIds } = createFakeDevServer({});
    configureServer(server);

    await (
      transformPlugin!.transform as (
        code: string,
        id: string
      ) => Promise<unknown>
    )(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "blue" } });`,
      "/src/box.ts"
    );

    expect(invalidatedIds).toEqual([]);
  });

  it("prunes unused CSS rules when bundle chunks are passed to render", async () => {
    const { transformer, renderer } = createHarness();
    const [transformPlugin] = transformer.hooks();
    (transformPlugin!.buildStart as () => void)();

    await (
      transformPlugin!.transform as (
        code: string,
        id: string
      ) => Promise<unknown>
    )(
      `import { defineStyles } from "vaporcss";
       export const used = defineStyles({ box: { color: "red" } });
       export const unused = defineStyles({ box: { color: "blue" } });`,
      "/src/styles.ts"
    );

    const css = renderer.render({
      "index.js": { type: "chunk", code: `const cls = "box vpr-c3a1782";` },
    });

    expect(css).toBe(".vpr-c3a1782{color:red;}");
  });

  it("rejects with a code frame error on unsupported expressions in defineStyles", async () => {
    const { transformer } = createHarness();
    const [transformPlugin] = transformer.hooks();
    const transform = transformPlugin!.transform as (
      code: string,
      id: string
    ) => Promise<unknown>;

    await expect(
      transform(
        `import { defineStyles } from "vaporcss";
         const dynamicColor = getColor();
         export const s = defineStyles({ box: { color: dynamicColor } });`,
        "/src/box.ts"
      )
    ).rejects.toThrow(
      'AstStyleEvaluator: unsupported expression type "Identifier" in defineStyles'
    );
  });

  it("injects virtual dev stylesheet script via transformIndexHtml", () => {
    const ruleStore = new RuleStore();
    const devCss = new ViteDevCss(ruleStore, "vapor.css");
    const [, servePlugin] = devCss.hooks();
    const transformIndexHtml = servePlugin!.vite!.transformIndexHtml as (
      html: string,
      ctx: { server?: { config: { base: string } } }
    ) => { html: string; tags: Array<Record<string, unknown>> };

    const result = transformIndexHtml("<html><body></body></html>", {
      server: { config: { base: "/app/" } },
    });

    expect(result.tags).toEqual([
      {
        tag: "script",
        attrs: {
          type: "module",
          src: "/app/@id/__x00__virtual:vapor-dev.css",
        },
        injectTo: "body",
      },
    ]);
  });

  it("serves compiled CSS over HTTP for fileName and passes through other routes", async () => {
    const { transformer, configureServer } = createHarness();
    const [transformPlugin] = transformer.hooks();
    const middlewares: Array<
      (
        req: { method?: string; url?: string },
        res: {
          statusCode?: number;
          headers: Record<string, string>;
          body?: string;
          setHeader: (k: string, v: string) => void;
          end: (body?: string) => void;
        },
        next: () => void
      ) => void
    > = [];
    const server = {
      config: { base: "/" },
      middlewares: {
        use: (fn: (typeof middlewares)[number]) => {
          middlewares.push(fn);
        },
      },
      moduleGraph: { getModuleById: () => undefined },
    } as unknown as ViteDevServer;
    configureServer(server);
    await (
      transformPlugin!.transform as (
        code: string,
        id: string
      ) => Promise<unknown>
    )(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      "/src/box.ts"
    );

    const headers: Record<string, string> = {};
    let body: string | undefined;
    let nextCalled = false;
    const res = {
      statusCode: 0,
      headers,
      setHeader: (k: string, v: string) => {
        headers[k] = v;
      },
      end: (b?: string) => {
        body = b;
      },
    };
    middlewares[0]!(
      { method: "GET", url: "/vapor.css?t=123" },
      res,
      () => {
        nextCalled = true;
      }
    );

    expect(nextCalled).toBe(false);
    expect(res.statusCode).toBe(200);
    expect(headers["Content-Type"]).toBe("text/css");
    expect(body).toBe(".vpr-c3a1782{color:red;}");

    middlewares[0]!({ method: "GET", url: "/other.css" }, res, () => {
      nextCalled = true;
    });
    expect(nextCalled).toBe(true);
  });

  it("configures server.warmup.clientFiles when not already set", () => {
    const devCss = new ViteDevCss(new RuleStore(), "vapor.css");
    const [resolvePlugin] = devCss.hooks();
    const configHook = resolvePlugin!.vite!.config as (config: {
      server?: { warmup?: { clientFiles?: string[] } };
    }) => unknown;

    expect(configHook({})).toEqual({
      server: {
        warmup: {
          clientFiles: [
            "./index.html",
            "./src/**/*.{js,jsx,ts,tsx,mjs,mts}",
          ],
        },
      },
    });
    expect(
      configHook({ server: { warmup: { clientFiles: ["./custom.ts"] } } })
    ).toBeUndefined();
  });

  it("reloads virtual CSS on ws connection when rules changed after load", async () => {
    const { transformer, configureServer, load } = createHarness();
    const [transformPlugin] = transformer.hooks();
    const connectionHandlers: Array<() => void> = [];
    const reloadedIds: string[] = [];
    const invalidatedIds: string[] = [];
    const server = {
      ws: {
        on: (event: string, fn: () => void) => {
          if (event === "connection") connectionHandlers.push(fn);
        },
      },
      moduleGraph: {
        getModuleById: (id: string) =>
          id === "\0virtual:vapor-dev.css" ? { id } : undefined,
        invalidateModule: (mod: { id: string }) => {
          invalidatedIds.push(mod.id);
        },
      },
      reloadModule: (mod: { id: string }) => {
        reloadedIds.push(mod.id);
      },
    } as unknown as ViteDevServer;
    configureServer(server);

    load("\0virtual:vapor-dev.css");
    await (
      transformPlugin!.transform as (
        code: string,
        id: string
      ) => Promise<unknown>
    )(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      "/src/box.ts"
    );
    invalidatedIds.length = 0;
    reloadedIds.length = 0;

    connectionHandlers[0]!();

    expect(invalidatedIds).toEqual(["\0virtual:vapor-dev.css"]);
    expect(reloadedIds).toEqual(["\0virtual:vapor-dev.css"]);
  });

  it("warms up local module scripts in transformIndexHtml", async () => {
    const devCss = new ViteDevCss(new RuleStore(), "vapor.css");
    const [, servePlugin] = devCss.hooks();
    const warmedUrls: string[] = [];
    const transformIndexHtml = servePlugin!.vite!.transformIndexHtml as (
      html: string,
      ctx: {
        server?: {
          config: { base: string };
          warmupRequest: (url: string) => Promise<void>;
        };
      }
    ) => Promise<{ html: string; tags: Array<Record<string, unknown>> }>;

    await transformIndexHtml(
      `<html><body>
        <script type="module" src="/app/src/main.tsx"></script>
        <script type="module" src="https://cdn.example.com/lib.js"></script>
        <script type="module" src="/@vite/client"></script>
      </body></html>`,
      {
        server: {
          config: { base: "/app/" },
          warmupRequest: async (url: string) => {
            warmedUrls.push(url);
          },
        },
      }
    );

    expect(warmedUrls).toEqual(["/src/main.tsx"]);
  });

  function createHarness() {
    const ruleStore = new RuleStore();
    const renderer = new CssRenderer(ruleStore, {}, "vapor.css");
    const ctx = new VaporContext({}, "vapor.css", ruleStore, renderer);
    const transformer = new Transformer(ctx);
    const devCss = new ViteDevCss(ruleStore, "vapor.css");
    const [resolvePlugin, servePlugin] = devCss.hooks();

    return {
      ruleStore,
      renderer,
      transformer,
      configureServer: resolvePlugin!.vite!.configureServer as (
        server: ViteDevServer
      ) => void,
      load: servePlugin!.load as (id: string) => unknown,
    };
  }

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
