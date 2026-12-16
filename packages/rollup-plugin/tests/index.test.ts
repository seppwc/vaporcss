import { describe, it, expect } from "vitest";
import { rollup, type Plugin } from "rollup";
import path from "node:path";
import ts from "typescript";
import VaporCSSPlugin from "../src/index";

function virtualEntryPlugin(files: Record<string, string>): Plugin {
  return {
    name: "test-virtual-entry",
    resolveId(id) {
      return id in files ? id : null;
    },
    load(id) {
      return id in files ? files[id] : null;
    },
  };
}

function transpileTypeScriptPlugin(): Plugin {
  return {
    name: "test-ts-transpile",
    transform(code, id) {
      if (!/\.[mc]?tsx?$/i.test(id)) return null;
      const result = ts.transpileModule(code, {
        fileName: id,
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2020,
          jsx: ts.JsxEmit.React,
        },
      });
      return {
        code: result.outputText,
        map: null,
      };
    },
  };
}

async function bundleVirtual(
  files: Record<string, string>,
  entry = "entry.js"
) {
  const bundle = await rollup({
    input: entry,
    plugins: [
      virtualEntryPlugin(files),
      VaporCSSPlugin(),
      transpileTypeScriptPlugin(),
    ],
  });

  const { output } = await bundle.generate({
    file: path.resolve(__dirname, "builds/bundle.js"),
  });

  let css: string | undefined;
  let js: string | undefined;

  for (const chunkOrAsset of output) {
    if (chunkOrAsset.fileName === "vapor.css" && chunkOrAsset.type === "asset") {
      css = String(chunkOrAsset.source);
    } else if (chunkOrAsset.fileName === "bundle.js" && chunkOrAsset.type === "chunk") {
      js = chunkOrAsset.code;
    }
  }

  return { css, js };
}

describe("rollup-plugin", () => {
  it("emits vapor.css asset and rewrites defineStyles calls in bundle", async () => {
    const { css, js } = await bundleVirtual({
      "entry.js": `
        import { defineStyles } from "vaporcss";
        export default defineStyles({
          container: { background: "red", color: "white" },
          button: { background: "indigo", color: "white" },
        });
      `,
    });

    expect(css).toBe(
      [
        ".vpr-629cc13{background:red;}",
        ".vpr-100c70e3{color:white;}",
        ".vpr-2a9e0b7{background:indigo;}",
      ].join("\n")
    );
    expect(js).toContain('container: "container vpr-629cc13 vpr-100c70e3"');
    expect(js).toContain('button: "button vpr-2a9e0b7 vpr-100c70e3"');
  });

  it("deduplicates shared CSS rules across multiple bundled modules", async () => {
    const { css } = await bundleVirtual({
      "shared.js": `
        import { defineStyles } from "vaporcss";
        export const shared = defineStyles({
          badge: { color: "white" },
        });
      `,
      "entry.js": `
        import { defineStyles } from "vaporcss";
        export { shared } from "shared.js";
        export const local = defineStyles({
          panel: { color: "white", background: "blue" },
        });
      `,
    });

    expect(css).toBe(
      [
        ".vpr-100c70e3{color:white;}",
        ".vpr-a2a26b3{background:blue;}",
      ].join("\n")
    );
  });

  it("omits vapor.css asset when no vaporcss styles are present", async () => {
    const { css, js } = await bundleVirtual({
      "entry.js": `export const value = 42;`,
    });

    expect(css).toBeUndefined();
    expect(js).toContain("const value = 42;");
  });

  it("transforms TypeScript and TSX modules when paired with a TS transpiler", async () => {
    const { css, js } = await bundleVirtual(
      {
        "component.tsx": `
          import { defineStyles } from "vaporcss";
          const styles = defineStyles({
            container: { background: "blue", color: "white" },
          });
          export const Box = () => <div className={styles.container} />;
        `,
      },
      "component.tsx"
    );

    expect(css).toBe(
      [
        ".vpr-a2a26b3{background:blue;}",
        ".vpr-100c70e3{color:white;}",
      ].join("\n")
    );
    expect(js).toContain("container vpr-a2a26b3 vpr-100c70e3");
  });

  it("post-processes vapor.css with lightningcss when enabled", async () => {
    const bundle = await rollup({
      input: "entry.js",
      plugins: [
        virtualEntryPlugin({
          "entry.js": `
            import { defineStyles } from "vaporcss";
            export const styles = defineStyles({
              container: { background: "red", color: "white" },
            });
          `,
        }),
        VaporCSSPlugin({ lightningcss: true }),
      ],
    });

    const { output } = await bundle.generate({
      file: path.resolve(__dirname, "builds/bundle.js"),
    });
    const asset = output.find(
      (item) => item.fileName === "vapor.css" && item.type === "asset"
    );

    expect(asset && asset.type === "asset" ? String(asset.source) : "").toBe(
      ".vpr-629cc13{background:red}.vpr-100c70e3{color:#fff}"
    );
  });
});
