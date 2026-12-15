import type { PluginContext, TransformResult, Plugin } from "rollup";
import {
  compileStyleRules,
  transformVaporModule,
  type StyleRulesMap,
  type VaporPluginOptions,
} from "@vaporcss/babel-plugin";

export default function VaporRollupPlugin(
  options: VaporPluginOptions = {}
): Plugin {
  const fileName = "vapor.css";
  let styleRules: StyleRulesMap = {};

  return {
    name: "rollup-plugin-vapor",
    buildStart() {
      styleRules = {};
    },
    generateBundle(this: PluginContext) {
      const css = compileStyleRules(styleRules);
      if (!css) return;

      this.emitFile({
        fileName,
        source: css,
        type: "asset",
      });
    },
    shouldTransformCachedModule({ id, meta }) {
      const rules = (meta as any)?.vaporcss?.rules;
      if (rules) {
        styleRules[id] = rules;
      }
      return false;
    },
    async transform(
      inputCode: string,
      id: string
    ): Promise<null | TransformResult> {
      const result = await transformVaporModule(inputCode, id, options);

      if (!result) {
        return null;
      }

      styleRules[id] = result.rules;

      return {
        code: result.code,
        map: result.map,
        meta: result.metadata,
      };
    },
  };
}
