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

const PSEUDO_CLASS_ORDER: Record<string, number> = {
  link: 0,
  visited: 1,
  "focus-within": 2,
  hover: 3,
  focus: 4,
  "focus-visible": 5,
  active: 6,
};

interface RuleSortKey {
  atRuleTier: number;
  selectorTier: number;
  pseudoOrder: number;
}

function getSelectorSortKey(selector: string): {
  selectorTier: number;
  pseudoOrder: number;
} {
  if (selector === "") {
    return { selectorTier: 0, pseudoOrder: 0 };
  }

  const pseudoMatches = Array.from(
    selector.matchAll(/(?<!:):([a-zA-Z-]+)(?:\([^)]*\))?/g)
  );

  if (pseudoMatches.length === 0) {
    return { selectorTier: 1, pseudoOrder: 0 };
  }

  let maxLvhaOrder = -1;
  for (const match of pseudoMatches) {
    const name = match[1];
    if (name !== undefined && name in PSEUDO_CLASS_ORDER) {
      const order = PSEUDO_CLASS_ORDER[name]!;
      if (order > maxLvhaOrder) {
        maxLvhaOrder = order;
      }
    }
  }

  if (maxLvhaOrder >= 0) {
    return { selectorTier: 3, pseudoOrder: maxLvhaOrder };
  }

  return { selectorTier: 2, pseudoOrder: 0 };
}

function getRuleSortKey([hash, css]: VaporRule): RuleSortKey {
  let rest = css;
  const atRules: string[] = [];

  while (rest.startsWith("@")) {
    const braceIdx = rest.indexOf("{");
    if (braceIdx === -1) break;
    atRules.push(rest.slice(0, braceIdx).trim());
    rest = rest.slice(braceIdx + 1);
  }

  let atRuleTier = 0;
  if (atRules.length > 0) {
    const outerAtRule = atRules[0]!;
    if (outerAtRule.startsWith("@media")) {
      atRuleTier = 1;
    } else if (outerAtRule.startsWith("@supports")) {
      atRuleTier = 2;
    } else {
      atRuleTier = 3;
    }
  }

  const bodyBraceIdx = rest.indexOf("{");
  const fullSelector = bodyBraceIdx === -1 ? rest : rest.slice(0, bodyBraceIdx);
  const classPrefix = `.${hash}`;
  const selector = fullSelector.startsWith(classPrefix)
    ? fullSelector.slice(classPrefix.length)
    : fullSelector.replace(/^\.[^\s:[\]>+~]+/, "");

  const { selectorTier, pseudoOrder } = getSelectorSortKey(selector);

  return { atRuleTier, selectorTier, pseudoOrder };
}

function compareRules(a: VaporRule, b: VaporRule): number {
  const keyA = getRuleSortKey(a);
  const keyB = getRuleSortKey(b);

  if (keyA.atRuleTier !== keyB.atRuleTier) {
    return keyA.atRuleTier - keyB.atRuleTier;
  }
  if (keyA.selectorTier !== keyB.selectorTier) {
    return keyA.selectorTier - keyB.selectorTier;
  }
  return keyA.pseudoOrder - keyB.pseudoOrder;
}

export function compileStyleRules(styleRules: StyleRulesMap): string {
  const rules = Object.values(styleRules).flat();

  if (rules.length === 0) {
    return "";
  }

  const seen = new Set<string>();
  const uniqueRules: VaporRule[] = [];

  for (const rule of rules) {
    const [hash] = rule;
    if (!seen.has(hash)) {
      seen.add(hash);
      uniqueRules.push(rule);
    }
  }

  uniqueRules.sort(compareRules);

  return uniqueRules.map(([, css]) => css).join("\n");
}
