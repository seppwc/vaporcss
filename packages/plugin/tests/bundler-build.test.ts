import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { rolldown } from "rolldown";
import { rollup } from "rollup";
import { describe, it, expect } from "vitest";
import rolldownVapor from "../src/bundlers/rolldown";
import rollupVapor from "../src/bundlers/rollup";
import viteVapor from "../src/bundlers/vite";

const SLOW_LOAD_MS = 50;

describe("Bundler Build Integration", () => {
  it("transforms modules, prunes unused rules, and emits vapor.css in a Rollup build", async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "vaporcss-rollup-"));
    try {
      const stylesPath = path.join(tempDir, "styles.js");
      const entryPath = path.join(tempDir, "entry.js");
      fs.writeFileSync(
        stylesPath,
        `import { defineStyles } from "vaporcss";
         export const used = defineStyles({ box: { color: "red" } });
         export const unused = defineStyles({ box: { color: "blue" } });`
      );
      fs.writeFileSync(
        entryPath,
        `import { used } from "./styles.js";
         export default used.box;`
      );

      const bundle = await rollup({
        input: entryPath,
        plugins: [rollupVapor({ fileName: "styles.css" })],
      });
      const { output } = await bundle.generate({ format: "esm" });
      await bundle.close();

      const jsChunk = output.find((item) => item.type === "chunk");
      const cssAsset = output.find(
        (item) => item.type === "asset" && item.fileName === "styles.css"
      );

      expect(jsChunk?.type === "chunk" && jsChunk.code).toContain("vpr-c3a1782");
      expect(cssAsset?.type === "asset" && cssAsset.source).toBe(
        ".vpr-c3a1782{color:red;}"
      );
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it.each(["red.js", "blue.js"])(
    "writes the same CSS when %s is the slowest module to load",
    async (slowModule) => {
      const sources: Record<string, string> = {
        "entry.js": `import { red } from "red.js";
          import { blue } from "blue.js";
          export default red.box + blue.box;`,
        "red.js": `import { defineStyles } from "vaporcss";
          export const red = defineStyles({ box: { color: "red" } });`,
        "blue.js": `import { defineStyles } from "vaporcss";
          export const blue = defineStyles({ box: { color: "blue" } });`,
      };
      const virtualModules = {
        name: "virtual-modules",
        resolveId: (id: string) => id,
        load: async (id: string) => {
          if (id === slowModule) await delay(SLOW_LOAD_MS);
          return sources[id];
        },
      };

      const bundle = await rollup({
        input: "entry.js",
        plugins: [virtualModules, rollupVapor()],
      });
      const { output } = await bundle.generate({ format: "esm" });
      await bundle.close();

      const cssAsset = output.find((item) => item.fileName === "vapor.css");
      expect(cssAsset?.type === "asset" && cssAsset.source).toBe(
        ".vpr-88f97a7{color:blue;}\n.vpr-c3a1782{color:red;}"
      );
    }
  );

  it("transforms modules, prunes unused rules, and emits vapor.css in a Rolldown build", async () => {
    const tempDir = fs.mkdtempSync(
      path.join(os.tmpdir(), "vaporcss-rolldown-")
    );
    try {
      const stylesPath = path.join(tempDir, "styles.js");
      const entryPath = path.join(tempDir, "entry.js");
      fs.writeFileSync(
        stylesPath,
        `import { defineStyles } from "vaporcss";
         export const used = defineStyles({ box: { color: "red" } });
         export const unused = defineStyles({ box: { color: "blue" } });`
      );
      fs.writeFileSync(
        entryPath,
        `import { used } from "./styles.js";
         export default used.box;`
      );

      const bundle = await rolldown({
        input: entryPath,
        plugins: [rolldownVapor({ fileName: "styles.css" })],
      });
      const { output } = await bundle.generate({ format: "esm" });
      await bundle.close();

      const jsChunk = output.find((item) => item.type === "chunk");
      const cssAsset = output.find(
        (item) => item.type === "asset" && item.fileName === "styles.css"
      );

      expect(jsChunk?.type === "chunk" && jsChunk.code).toContain("vpr-c3a1782");
      expect(cssAsset?.type === "asset" && cssAsset.source).toBe(
        ".vpr-c3a1782{color:red;}"
      );
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it.each([
    ["Vite 6", () => import("vite-6")],
    ["Vite 7", () => import("vite-7")],
    ["Vite 8", () => import("vite-8")],
  ])(
    "writes the styles of an earlier server build into the client output in %s",
    async (_version, importVite) => {
      const { createBuilder } = (await importVite()) as typeof import("vite-6");
      const tempDir = fs.realpathSync(
        fs.mkdtempSync(path.join(os.tmpdir(), "vaporcss-vite-environments-"))
      );
      try {
        fs.writeFileSync(
          path.join(tempDir, "server.js"),
          `import { defineStyles } from "vaporcss";
           export const page = defineStyles({ title: { color: "red" } });`
        );
        fs.writeFileSync(
          path.join(tempDir, "client.js"),
          `import { defineStyles } from "vaporcss";
           const island = defineStyles({ box: { color: "blue" } });
           document.body.className = island.box;`
        );

        const builder = await createBuilder({
          root: tempDir,
          logLevel: "silent",
          plugins: [viteVapor()],
          environments: {
            prerender: {
              consumer: "server",
              build: {
                outDir: "dist/.prerender",
                rollupOptions: { input: path.join(tempDir, "server.js") },
              },
            },
            client: {
              build: {
                outDir: "dist/client",
                rollupOptions: { input: path.join(tempDir, "client.js") },
              },
            },
          },
        });
        await builder.build(builder.environments.prerender!);
        await builder.build(builder.environments.client!);

        const css = fs.readFileSync(
          path.join(tempDir, "dist/client/vapor.css"),
          "utf8"
        );
        expect(css.split("\n").sort()).toEqual([
          ".vpr-88f97a7{color:blue;}",
          ".vpr-c3a1782{color:red;}",
        ]);
      } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    }
  );

  describe.each([
    ["Vite 5", () => import("vite")],
    ["Vite 6", () => import("vite-6")],
    ["Vite 7", () => import("vite-7")],
    ["Vite 8", () => import("vite-8")],
  ])("%s", async (_version, importVite) => {
    const { build: viteBuild, createServer: createViteServer } =
      (await importVite()) as typeof import("vite");

    it("transforms modules, emits vapor.css, and injects stylesheet link in a Vite build", async () => {
      const tempDir = fs.realpathSync(
        fs.mkdtempSync(path.join(os.tmpdir(), "vaporcss-vite-"))
      );
      try {
        fs.writeFileSync(
          path.join(tempDir, "index.html"),
          `<!doctype html><html><head></head><body><script type="module" src="/main.js"></script></body></html>`
        );
        fs.writeFileSync(
          path.join(tempDir, "main.js"),
          `import { defineStyles } from "vaporcss";
           const styles = defineStyles({ box: { color: "red" } });
           document.body.className = styles.box;`
        );

        await viteBuild({
          root: tempDir,
          logLevel: "silent",
          plugins: [viteVapor({ fileName: "vapor.css" })],
          build: {
            outDir: path.join(tempDir, "dist"),
            write: true,
          },
        });

        const css = fs.readFileSync(
          path.join(tempDir, "dist/vapor.css"),
          "utf8"
        );
        const html = fs.readFileSync(
          path.join(tempDir, "dist/index.html"),
          "utf8"
        );

        expect(css).toBe(".vpr-c3a1782{color:red;}");
        expect(html).toContain('<link rel="stylesheet" href="/vapor.css">');
      } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    });

    it("builds styles that use a defineVar variable from another file", async () => {
      const tempDir = fs.realpathSync(
        fs.mkdtempSync(path.join(os.tmpdir(), "vaporcss-vite-variables-"))
      );
      try {
        fs.writeFileSync(
          path.join(tempDir, "index.html"),
          `<!doctype html><html><head></head><body><script type="module" src="/main.js"></script></body></html>`
        );
        fs.writeFileSync(
          path.join(tempDir, "variables.js"),
          `import { defineVar } from "vaporcss";
           export const ink = defineVar("#111");`
        );
        fs.writeFileSync(
          path.join(tempDir, "main.js"),
          `import { defineStyles } from "vaporcss";
           import { ink } from "./variables.js";
           const styles = defineStyles({ title: { color: ink } });
           document.body.className = styles.title;`
        );

        await viteBuild({
          root: tempDir,
          logLevel: "silent",
          plugins: [viteVapor()],
        });

        const css = fs.readFileSync(
          path.join(tempDir, "dist/vapor.css"),
          "utf8"
        );
        expect(css).toMatch(/\{color:var\(--vcp-[a-z0-9]+,#111\);\}$/);
      } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    });

    it("injects dev stylesheet in index.html and serves compiled CSS in Vite serve mode", async () => {
      const tempDir = fs.realpathSync(
        fs.mkdtempSync(path.join(os.tmpdir(), "vaporcss-vite-serve-"))
      );
      const server = await createViteServer({
        root: tempDir,
        logLevel: "silent",
        plugins: [viteVapor({ fileName: "vapor.css" })],
        server: { port: 0 },
      });
      try {
        fs.writeFileSync(
          path.join(tempDir, "index.html"),
          `<!doctype html><html><head></head><body><script type="module" src="/main.js"></script></body></html>`
        );
        fs.writeFileSync(
          path.join(tempDir, "main.js"),
          `import { defineStyles } from "vaporcss";
           const styles = defineStyles({ box: { color: "red" } });
           document.body.className = styles.box;`
        );

        await server.listen();
        const address = server.httpServer?.address();
        if (!address || typeof address === "string") {
          throw new Error("Expected Vite dev server to bind a numeric port");
        }
        const baseUrl = `http://localhost:${address.port}`;

        const htmlRes = await fetch(`${baseUrl}/`);
        const html = await htmlRes.text();
        expect(htmlRes.status).toBe(200);
        expect(html).toContain(
          '<script type="module" src="/@id/__x00__virtual:vapor-dev.css"></script>'
        );

        await fetch(`${baseUrl}/main.js`);

        const virtualCssRes = await fetch(
          `${baseUrl}/@id/__x00__virtual:vapor-dev.css`
        );
        const virtualCssJs = await virtualCssRes.text();
        expect(virtualCssRes.status).toBe(200);
        expect(virtualCssJs).toContain(".vpr-c3a1782{color:red;}");

        const httpCssRes = await fetch(`${baseUrl}/vapor.css`);
        const httpCss = await httpCssRes.text();
        expect(httpCssRes.status).toBe(200);
        expect(httpCssRes.headers.get("content-type")).toContain("text/css");
        expect(httpCss).toBe(".vpr-c3a1782{color:red;}");
      } finally {
        await server.close();
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    });

    it("includes styles on initial cold Vite dev load before client fetches entry scripts", async () => {
      const tempDir = fs.realpathSync(
        fs.mkdtempSync(path.join(os.tmpdir(), "vaporcss-vite-cold-"))
      );
      fs.mkdirSync(path.join(tempDir, "src"));
      fs.writeFileSync(
        path.join(tempDir, "index.html"),
        `<!doctype html><html><head></head><body><script type="module" src="/src/main.js"></script></body></html>`
      );
      fs.writeFileSync(
        path.join(tempDir, "src/main.js"),
        `import { defineGlobalStyles, defineStyles } from "vaporcss";
         defineGlobalStyles({ body: { margin: 0 } });
         const styles = defineStyles({ box: { color: "red" } });
         document.body.className = styles.box;`
      );
      const server = await createViteServer({
        root: tempDir,
        logLevel: "silent",
        plugins: [viteVapor({ fileName: "vapor.css" })],
        server: { port: 0 },
      });
      try {
        await server.listen();
        const address = server.httpServer?.address();
        if (!address || typeof address === "string") {
          throw new Error("Expected Vite dev server to bind a numeric port");
        }
        const baseUrl = `http://localhost:${address.port}`;

        const htmlRes = await fetch(`${baseUrl}/`);
        expect(htmlRes.status).toBe(200);

        const virtualCssRes = await fetch(
          `${baseUrl}/@id/__x00__virtual:vapor-dev.css`
        );
        const virtualCssJs = await virtualCssRes.text();
        expect(virtualCssRes.status).toBe(200);
        expect(virtualCssJs).toContain("body{margin:0;}");
        expect(virtualCssJs).toContain(".vpr-c3a1782{color:red;}");
      } finally {
        await server.close();
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    });
  });
});
