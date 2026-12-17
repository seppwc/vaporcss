import type { UnpluginInstance } from "unplugin";
import type { VaporPluginOptions } from "@vaporcss/core";
import { StandardBundlerAdapter } from "../bundler/bundler.adapter";

type WebpackPlugin = ReturnType<
  UnpluginInstance<VaporPluginOptions | undefined>["webpack"]
>;

export class WebpackAdapter extends StandardBundlerAdapter<WebpackPlugin> {
  protected invokeUnplugin(
    unplugin: UnpluginInstance<VaporPluginOptions | undefined>
  ): WebpackPlugin {
    return unplugin.webpack(this.options);
  }
}
