import { transformAsync } from "@babel/core";
import VaporCSSPlugin, { type VaporPluginOptions } from "./index";

export type VaporRule = [hash: string, css: string];
export type StyleRulesMap = Record<string, VaporRule[]>;

const DEFAULT_IMPORT_SOURCES = ["vaporcss"];

export interface TransformVaporResult {
  code: string;
  map: any;
  rules: VaporRule[];
  metadata: Record<string, any>;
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

function getBabelPlugins(id: string, options: VaporPluginOptions): any[] {
  const cleanId = id.split(/[?#]/, 1)[0] ?? id;
  const plugins: any[] = [];

  if (/\.[mc]?ts$/i.test(cleanId)) {
    plugins.push(["@babel/plugin-syntax-typescript", { isTSX: false }]);
  } else if (/\.tsx$/i.test(cleanId)) {
    plugins.push(["@babel/plugin-syntax-typescript", { isTSX: true }]);
  } else {
    plugins.push("@babel/plugin-syntax-jsx");
  }

  plugins.push([VaporCSSPlugin, options]);
  return plugins;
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

  const metadata = (result.metadata ?? {}) as Record<string, any>;
  const rules: VaporRule[] = metadata.vaporcss?.rules ?? [];

  return {
    code: result.code,
    map: result.map,
    rules,
    metadata,
  };
}

export function compileStyleRules(styleRules: StyleRulesMap): string {
  const rules = Object.values(styleRules).flat();

  if (rules.length === 0) {
    return "";
  }

  const seen = new Set<string>();
  const output: string[] = [];

  for (const [hash, css] of rules) {
    if (!seen.has(hash)) {
      seen.add(hash);
      output.push(css);
    }
  }

  return output.join("\n");
}
