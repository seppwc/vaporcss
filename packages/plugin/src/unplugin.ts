import { createUnplugin } from "unplugin";
import type { VaporPluginOptions } from "@vaporcss/core";
import { AdapterFactory } from "./adapter-factory";
import { VaporBundlerAdapter } from "./domain/bundler/vapor-bundler.adapter";

export {
  VaporBundlerAdapter,
  type VaporBundleEntry,
  type VaporOutputBundle,
} from "./domain/bundler/vapor-bundler.adapter";

export const vaporUnplugin = createUnplugin<VaporPluginOptions | undefined>(
  (options = {}, meta) => {
    const adapter = AdapterFactory.createAdapter(meta.framework, options);
    return adapter.createUnpluginOptions(new VaporBundlerAdapter(options));
  }
);
