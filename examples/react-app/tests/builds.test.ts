import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { describe, it, expect } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function runBuild(scriptName: string): void {
  execFileSync("pnpm", ["run", scriptName], {
    cwd: rootDir,
    stdio: "pipe",
  });
}

function findJsFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findJsFiles(fullPath));
    } else if (entry.name.endsWith(".js")) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("Example React App Plugin Builds", () => {
  it.each([
    { target: "vite", script: "build:vite", emitsCss: true, prunesUnused: true },
    { target: "rollup", script: "build:rollup", emitsCss: true, prunesUnused: true },
    { target: "rolldown", script: "build:rolldown", emitsCss: true, prunesUnused: true },
    { target: "esbuild", script: "build:esbuild", emitsCss: false, prunesUnused: false },
    { target: "webpack", script: "build:webpack", emitsCss: false, prunesUnused: false },
    { target: "rspack", script: "build:rspack", emitsCss: false, prunesUnused: false },
    { target: "babel", script: "build:babel", emitsCss: true, prunesUnused: false },
  ])(
    "builds React app with @vaporcss/plugin/$target",
    ({ target, script, emitsCss, prunesUnused }) => {
      runBuild(script);

      const outDir = path.join(rootDir, "dist", target);
      const jsFiles = findJsFiles(outDir);
      expect(jsFiles.length).toBeGreaterThan(0);

      const combinedJs = jsFiles
        .map((file) => fs.readFileSync(file, "utf8"))
        .join("\n");
      expect(combinedJs).toContain("vpr-919ff38");
      expect(combinedJs).not.toContain("defineStyles(");

      if (emitsCss) {
        const css = fs.readFileSync(path.join(outDir, "vapor.css"), "utf8");
        expect(css).toContain("@layer global");
        expect(css).toContain("@layer theme");
        expect(css).toContain(".vpr-919ff38{padding:24px;}");
        expect(css).toContain("@keyframes vpr-k-fe88914");

        if (prunesUnused) {
          expect(css).not.toContain("color:#ef4444");
        }
      }

      if (target === "vite") {
        const html = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
        expect(html).toContain('<link rel="stylesheet" href="/vapor.css">');
      }
    },
    30_000
  );

  it("serves React app and compiled CSS in Vite dev mode", async () => {
    const server = await createServer({
      root: rootDir,
      configFile: path.join(rootDir, "configs/vite.config.ts"),
      logLevel: "silent",
      optimizeDeps: { noDiscovery: true },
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
      const html = await htmlRes.text();
      expect(htmlRes.status).toBe(200);
      expect(html).toContain(
        '<script type="module" src="/@id/__x00__virtual:vapor-dev.css"></script>'
      );

      await fetch(`${baseUrl}/src/main.tsx`);
      await fetch(`${baseUrl}/src/App.tsx`);
      await fetch(`${baseUrl}/src/tokens.ts`);

      const virtualCssRes = await fetch(
        `${baseUrl}/@id/__x00__virtual:vapor-dev.css`
      );
      const virtualCssJs = await virtualCssRes.text();
      expect(virtualCssRes.status).toBe(200);
      expect(virtualCssJs).toContain(".vpr-919ff38{padding:24px;}");

      const httpCssRes = await fetch(`${baseUrl}/vapor.css`);
      const httpCss = await httpCssRes.text();
      expect(httpCssRes.status).toBe(200);
      expect(httpCss).toContain(".vpr-919ff38{padding:24px;}");
    } finally {
      await server.close();
    }
  }, 30_000);
});
