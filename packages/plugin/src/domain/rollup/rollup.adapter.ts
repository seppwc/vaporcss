import type { UnpluginInstance, UnpluginOptions } from "unplugin";
import type { VaporPluginOptions } from "@vaporcss/core";
import { StandardBundlerAdapter } from "../bundler/bundler.adapter";
import type { VaporBundlerAdapter } from "../bundler/vapor-bundler.adapter";

type RollupPlugin = ReturnType<
  UnpluginInstance<VaporPluginOptions | undefined>["rollup"]
>;

export class RollupAdapter extends StandardBundlerAdapter<RollupPlugin> {
  protected override readonly pluginName = "rollup-plugin-vapor";

  protected override createBundlerHooks(
    core: VaporBundlerAdapter
  ): Partial<UnpluginOptions> {
    const emitCss = this.emitCssAsset.bind(this);

    return {
      rollup: {
        shouldTransformCachedModule({ id, meta }) {
          core.onShouldTransformCachedModule(id, meta);
          return false;
        },
        generateBundle(_options, bundle) {
          emitCss(this.emitFile.bind(this), core, bundle);
        },
      },
    };
  }

  protected invokeUnplugin(
    unplugin: UnpluginInstance<VaporPluginOptions | undefined>
  ): RollupPlugin {
    return unplugin.rollup(this.options);
  }
}
