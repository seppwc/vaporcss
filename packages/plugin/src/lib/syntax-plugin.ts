import type { PluginItem } from "@babel/core";
// @ts-expect-error -- no declaration file for Babel syntax plugin
import syntaxJsx from "@babel/plugin-syntax-jsx";
// @ts-expect-error -- no declaration file for Babel syntax plugin
import syntaxTypescript from "@babel/plugin-syntax-typescript";

const SYNTAX_PLUGIN_MATCHERS: ReadonlyArray<
  readonly [pattern: RegExp, plugin: PluginItem]
> = [
  [/\.[mc]?ts$/i, [syntaxTypescript as PluginItem, { isTSX: false }]],
  [/\.tsx$/i, [syntaxTypescript as PluginItem, { isTSX: true }]],
];

/**
 * Returns the plugin itself and not its name, because Babel looks a name up
 * from the user's project, which may not have the plugin installed.
 */
export function getSyntaxPlugin(filePath: string): PluginItem {
  return (
    SYNTAX_PLUGIN_MATCHERS.find(([pattern]) => pattern.test(filePath))?.[1] ??
    (syntaxJsx as PluginItem)
  );
}
