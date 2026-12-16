import { declare } from "@babel/helper-plugin-utils";
import type { PluginObj } from "@babel/core";
import type { VaporPluginOptions } from "@vaporcss/core";
import { BabelVaporAdapter } from "./adapter/babel-vapor-adapter";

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
} from "./bundler";
export { CssDeadCodeFilter, VaporOptions } from "@vaporcss/core";
export {
  createCssPostProcessor,
  LightningCssProcessor,
} from "./lib/lightningcss-processor";
export { extractRulesFromMeta } from "./lib/module-metadata";
export type {
  StyleRulesMap,
  TransformVaporResult,
  VaporRule,
} from "./bundler";

export default declare((_babel, options: VaporPluginOptions): PluginObj => {
  const adapter = new BabelVaporAdapter(options);

  return {
    name: "@vaporcss/babel-plugin",
    visitor: {
      Program: {
        enter(path, pass) {
          adapter.onProgramEnter(path, pass);
        },
      },
    },
  };
});
