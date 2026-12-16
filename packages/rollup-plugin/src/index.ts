import type { Plugin, PluginContext } from "rollup";
import type { VaporPluginOptions } from "@vaporcss/babel-plugin";
import { RollupVaporAdapter } from "./adapter/rollup-vapor-adapter";

export default function VaporRollupPlugin(
  options: VaporPluginOptions = {}
): Plugin {
  const fileName = options.fileName ?? "vapor.css";
  const adapter = new RollupVaporAdapter(options);

  return {
    name: "rollup-plugin-vapor",
    buildStart() {
      adapter.onBuildStart();
    },
    generateBundle(this: PluginContext, _options, bundle) {
      const css = adapter.onGenerateBundle(bundle);
      if (!css) return;

      this.emitFile({
        fileName,
        source: css,
        type: "asset",
      });
    },
    shouldTransformCachedModule({ id, meta }) {
      adapter.onShouldTransformCachedModule(id, meta);
      return false;
    },
    transform(inputCode: string, id: string) {
      return adapter.onTransform(inputCode, id);
    },
  };
}
