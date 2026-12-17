import type { Plugin } from "vite";
import type { VaporPluginOptions } from "@vaporcss/babel-plugin";
import { vaporUnplugin } from "@vaporcss/unplugin";

export default function VaporVitePlugin(
  options: VaporPluginOptions = {}
): Plugin[] {
  return vaporUnplugin.vite(options) as Plugin[];
}
