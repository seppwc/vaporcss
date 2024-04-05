import { transformAsync } from "@babel/core";
import type { PluginContext, TransformResult, Plugin } from "rollup";

import VaporCSSPlugin from "@vaporcss/babel-plugin";

export default function VaporRollupPlugin():Plugin {
  const importSources = ["vaporcss"];

  const fileName = "vapor.css";

  let StyleRules: Record<string, string> = {};
  return {
  
    name: "rollup-plugin-vapor",
    buildStart() {
      StyleRules = {};
    },
    generateBundle(this: PluginContext, options) {
      const rules: Array<any> = Object.values(StyleRules).flat();

      if (rules.length == 0) return;

      const css = Array.from(new Set(rules.map((rule) => rule[1]))).join("\n");



     console.log(this.emitFile({
        fileName: "vapor.css",
        source: css,
        type: "asset",
      }))
    },
    shouldTransformCachedModule({ id, meta }: { id: string; meta: any }) {
      StyleRules[id] = meta.vaporcss.rules;
      return false;
    },
    
    async transform(
      inputCode: string,
      id: string
    ): Promise<null | TransformResult> {
      if (!importSources.some((importName) => inputCode.includes(importName))) {
        return null;
      }

      const result = await transformAsync(inputCode, {
        babelrc: false,
        filename: id,
        plugins: [[VaporCSSPlugin, {}]],
      });



      if (result == null) {
        console.warn("vaporcss: transformAsync returned null");
        return { code: '' };
      }
      const { code, map, metadata } = result;

      if (code == null) {
        console.warn("vaporcss: transformAsync returned null");
        return { code: '' };
      }

      StyleRules[id] = (metadata as any).vaporcss.rules;

      return { code, map, meta: metadata as any };
    },
  };
}
