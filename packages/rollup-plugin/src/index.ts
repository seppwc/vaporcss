import type { Plugin } from "rollup";
import type { VaporPluginOptions } from "@vaporcss/babel-plugin";
import { vaporUnplugin } from "@vaporcss/unplugin";

export default function VaporRollupPlugin(
  options: VaporPluginOptions = {}
): Plugin {
  return vaporUnplugin.rollup(options) as Plugin;
}
