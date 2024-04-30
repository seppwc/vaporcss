import { transformAsync } from "@babel/core";
import type { Plugin } from "vite";
import CSSBabelPlugin from "./babel-plugin";

export default function Plugin(): Plugin {
  const importSources = ["my-css-lib"];

  let StyleRules: Record<string, string> = {};

  function compileStyles(): string {
    const rules = Object.values(StyleRules).flat();

    if (rules.length === 0) {
      return "";
    }

    const css = Array.from(
      new Set(rules.filter(Boolean).map((rule) => rule[1]))
    ).join("\n");

    return css;
  }

  return {
    name: "test-vite-plugin",
    buildStart() {
      StyleRules = {};
    },

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    shouldTransformCachedModule({ id, meta }: { id: string; meta: any }) {
      StyleRules[id] = meta.css.rules;
      return false;
    },

    generateBundle() {
      // Emit the collected CSS rules as an asset
      const cssRules = compileStyles();

      this.emitFile({
        type: "asset",
        fileName: "styles.css",
        source: cssRules,
      });
    },
    transformIndexHtml() {
      return [
        {
          tag: "link",
          attrs: {
            rel: "stylesheet",
            href: `styles.css`, 
            type: "text/css",
          },
          injectTo: "head", 
        },
      ];
    },

    async transform(inputCode: string, id: string) {
      if (
        !Array.from(importSources).some(
          (importName) =>
            inputCode.includes(`"${importName}"`) ||
            inputCode.includes(`'${importName}'`)
        )
      ) {
        return;
      }

      const result = await transformAsync(inputCode, {
        babelrc: false,
        filename: id,
        plugins: [[CSSBabelPlugin, {}]],
      });

      if (result == null) {
        return { code: "" };
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { code, map, metadata } = result as any;

      if (code == null) {
        return { code: "" };
      }

      if (!metadata) return { code: "" };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((metadata as any).css.rules.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        StyleRules[id] = (metadata as any).css.rules;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return { code, map, meta: metadata as any };
    },
  };
}
