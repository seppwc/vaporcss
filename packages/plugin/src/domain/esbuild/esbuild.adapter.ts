import type { UnpluginInstance } from "unplugin";
import type { VaporPluginOptions } from "@vaporcss/core";
import { StandardBundlerAdapter } from "../bundler/bundler.adapter";

type EsbuildPlugin = ReturnType<
  UnpluginInstance<VaporPluginOptions | undefined>["esbuild"]
>;

export class EsbuildAdapter extends StandardBundlerAdapter<EsbuildPlugin> {
  protected invokeUnplugin(
    unplugin: UnpluginInstance<VaporPluginOptions | undefined>
  ): EsbuildPlugin {
    return unplugin.esbuild(this.options);
  }
}
