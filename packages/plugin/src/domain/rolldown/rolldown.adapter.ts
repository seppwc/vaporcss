import type { UnpluginInstance, UnpluginOptions } from "unplugin";
import type { VaporPluginOptions } from "@vaporcss/core";
import { StandardBundlerAdapter } from "../bundler/bundler.adapter";
import type { VaporBundlerAdapter } from "../bundler/vapor-bundler.adapter";

type RolldownPlugin = ReturnType<
  UnpluginInstance<VaporPluginOptions | undefined>["rolldown"]
>;

export class RolldownAdapter extends StandardBundlerAdapter<RolldownPlugin> {
  protected override createBundlerHooks(
    core: VaporBundlerAdapter
  ): Partial<UnpluginOptions> {
    const emitCss = this.emitCssAsset.bind(this);

    return {
      rolldown: {
        generateBundle(_options, bundle) {
          emitCss(this.emitFile.bind(this), core, bundle);
        },
      },
    };
  }

  protected invokeUnplugin(
    unplugin: UnpluginInstance<VaporPluginOptions | undefined>
  ): RolldownPlugin {
    return unplugin.rolldown(this.options);
  }
}
