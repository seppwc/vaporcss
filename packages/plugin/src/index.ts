export {
  vaporUnplugin,
  type VaporBundleEntry,
  type VaporOutputBundle,
} from "./unplugin";

export {
  CssDeadCodeFilter,
  StylesheetCollector,
  VaporOptions,
  type CssPostProcessor,
  type LightningCssOptions,
  type StyleRulesMap,
  type VaporEnv,
  type VaporPluginOptions,
  type VaporRule,
} from "@vaporcss/core";
export {
  compileStyleRules,
  shouldTransformCode,
  transformVaporModule,
  type TransformVaporResult,
} from "./lib/bundler";
export {
  createCssPostProcessor,
  LightningCssProcessor,
} from "./lib/lightningcss-processor";
export { extractRulesFromMeta } from "./lib/module-metadata";
