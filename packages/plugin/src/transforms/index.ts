import { declare } from "@babel/helper-plugin-utils";
import type { PluginObj } from "@babel/core";
import type { VaporPluginOptions } from "@vaporcss/core";
import { BabelVaporAdapter } from "./babel.adapter";

export type {
  CssPostProcessor,
  LightningCssOptions,
  VaporEnv,
  VaporPluginOptions,
} from "@vaporcss/core";

export {
  compileStyleRules,
  shouldTransformCode,
  StylesheetCollector,
  transformVaporModule,
} from "../../lib/bundler";
export { CssDeadCodeFilter, VaporOptions } from "@vaporcss/core";
export {
  createCssPostProcessor,
  LightningCssProcessor,
} from "../../lib/lightningcss-processor";
export { extractRulesFromMeta } from "../../lib/module-metadata";
export type {
  StyleRulesMap,
  TransformVaporResult,
  VaporRule,
} from "../../lib/bundler";

export default declare((_babel, options: VaporPluginOptions): PluginObj => {
  const adapter = new BabelVaporAdapter(options);

  return {
    name: "@vaporcss/plugin/babel",
    visitor: {
      Program: {
        enter(path, pass) {
          adapter.onProgramEnter(path, pass);
        },
      },
    },
  };
});
