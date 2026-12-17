import type { UnpluginInstance } from "unplugin";
import type { VaporPluginOptions } from "@vaporcss/core";
import { StandardBundlerAdapter } from "../bundler/bundler.adapter";

type RspackPlugin = ReturnType<
  UnpluginInstance<VaporPluginOptions | undefined>["rspack"]
>;

export class RspackAdapter extends StandardBundlerAdapter<RspackPlugin> {
  protected invokeUnplugin(
    unplugin: UnpluginInstance<VaporPluginOptions | undefined>
  ): RspackPlugin {
    return unplugin.rspack(this.options);
  }
}
