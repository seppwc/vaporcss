import { transformAsync } from "@babel/core";
import type { PluginContext, TransformResult } from "rollup";

import VaporCSSPlugin from "@vaporcss/babel-plugin";

export default function vaporCssPlugin({
  importSources = ["vaporcss"],
  fileName = "vapor.css",
  babelOptions = {plugins: [], presets: []},
}: {
  importSources: any[];
  fileName?: string;
  babelOptions?: {
    plugins: any[];
    presets: any[];
  };
}) {
  const {plugins, ...otherBabelOptions}  = babelOptions

  let StyleRules: Record<string, string> = {};
  return {
    name: "rollup-plugin-vapor",
    buildStart() {
      StyleRules = {};
    },
    generateBundle(this: PluginContext) {
      const rules: Array<any> = Object.values(StyleRules).flat();

      if (rules.length > 0) {
        const css = Array.from(new Set(rules.map((rule) => rule[1]))).join(
          "\n"
        );

        this.emitFile({
          fileName,
          source: css,
          type: "asset",
        });
      }
    },
    shouldTransformCachedModule({ id, meta }: { id: string; meta: any }) {
      StyleRules[id] = meta.vaporcss.rules;
      return false;
    },
    async transform(
      inputCode: string,
      id: string
    ): Promise<null | TransformResult> {
      if (
        !importSources.some((importName) =>
          typeof importName === "string"
            ? inputCode.includes(importName)
            : inputCode.includes(importName.from)
        )
      ) {
        return null;
      }

      const result = await transformAsync(inputCode, {
        babelrc: false,
        filename: id,
        ...otherBabelOptions,
        plugins: [...plugins, [VaporCSSPlugin]],
      });
      if (result == null) {
        console.warn("vaporcss: transformAsync returned null");
        return { code: inputCode };
      }
      const { code, map, metadata } = result;

      if (code == null) {
        console.warn("vaporcss: transformAsync returned null");
        return { code: inputCode };
      }

      StyleRules[id] = (metadata as any).vaporcss.rules;

      return { code, map, meta: metadata as any };
    },
  };
}
