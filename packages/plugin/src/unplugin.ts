import { createUnplugin } from "unplugin";
import type { VaporPluginOptions } from "@vaporcss/core";
import { AdapterRegistry } from "./adapter-registry";
import { VaporContext } from "./core/context";
import { CssRenderer } from "./core/css-renderer";
import { RuleStore } from "./core/rule-store";
import { Transformer } from "./core/transformer";

export {
  type VaporBundleEntry,
  type VaporOutputBundle,
} from "./core/renderer";

export const vaporUnplugin = createUnplugin<VaporPluginOptions | undefined>(
  (options = {}, meta) => {
    const fileName = options.fileName ?? "vapor.css";
    const ruleStore = new RuleStore();
    const renderer = new CssRenderer(ruleStore, options, fileName);
    const ctx = new VaporContext(options, fileName, ruleStore, renderer);

    const factory = AdapterRegistry.resolve(meta.framework);
    const adapter = factory.create(ctx);

    return [...new Transformer(ctx).hooks(), ...adapter.hooks()];
  }
);
