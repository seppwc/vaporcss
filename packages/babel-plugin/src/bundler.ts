import {
  transformAsync,
  type BabelFileResult,
  type PluginItem,
} from "@babel/core";
import {
  StyleRule,
  Stylesheet,
  StylesheetCollector,
} from "@vaporcss/core";
import type {
  StyleRulesMap,
  VaporPluginOptions,
  VaporRule,
} from "@vaporcss/core";
import VaporCSSPlugin from "./index";
import type { VaporMetadataPayload } from "./lib/module-metadata";

export { StylesheetCollector };
export type { StyleRulesMap, VaporRule };

const DEFAULT_IMPORT_SOURCES = ["vaporcss"];

export interface VaporBabelMetadata {
  vaporcss?: VaporMetadataPayload;
}

export interface TransformVaporResult {
  code: string;
  map: BabelFileResult["map"];
  rules: VaporRule[];
  metadata: VaporBabelMetadata;
}

export function shouldTransformCode(
  inputCode: string,
  importSources: string[] = DEFAULT_IMPORT_SOURCES
): boolean {
  return importSources.some(
    (importName) =>
      inputCode.includes(`"${importName}"`) ||
      inputCode.includes(`'${importName}'`)
  );
}

const SYNTAX_PLUGIN_MATCHERS: ReadonlyArray<
  readonly [pattern: RegExp, plugin: PluginItem]
> = [
  [/\.[mc]?ts$/i, ["@babel/plugin-syntax-typescript", { isTSX: false }]],
  [/\.tsx$/i, ["@babel/plugin-syntax-typescript", { isTSX: true }]],
];

function getBabelPlugins(
  id: string,
  options: VaporPluginOptions
): PluginItem[] {
  const cleanId = id.split(/[?#]/, 1)[0] ?? id;
  const syntaxPlugin =
    SYNTAX_PLUGIN_MATCHERS.find(([pattern]) => pattern.test(cleanId))?.[1] ??
    "@babel/plugin-syntax-jsx";

  return [syntaxPlugin, [VaporCSSPlugin, options]];
}

export async function transformVaporModule(
  inputCode: string,
  id: string,
  options: VaporPluginOptions = {},
  importSources: string[] = DEFAULT_IMPORT_SOURCES
): Promise<TransformVaporResult | null> {
  if (!shouldTransformCode(inputCode, importSources)) {
    return null;
  }

  const result = await transformAsync(inputCode, {
    babelrc: false,
    filename: id,
    plugins: getBabelPlugins(id, options),
  });

  if (result == null || result.code == null) {
    return null;
  }

  const metadata = (result.metadata ?? {}) as VaporBabelMetadata;
  const rules: VaporRule[] = metadata.vaporcss?.rules ?? [];

  return {
    code: result.code,
    map: result.map ?? null,
    rules,
    metadata,
  };
}

export function compileStyleRules(styleRules: StyleRulesMap): string {
  const stylesheet = new Stylesheet();

  for (const rules of Object.values(styleRules)) {
    for (const tuple of rules) {
      stylesheet.addRule(StyleRule.fromTuple(tuple));
    }
  }

  return stylesheet.compile();
}
