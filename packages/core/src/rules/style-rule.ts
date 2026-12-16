import { CssSelector } from "./css-selector";
import { hash } from "../shared/hash";
import { kebabize } from "../shared/string";

export type VaporRule = [hash: string, css: string];

const RULE_ORIGIN_TIER = {
  GLOBAL: 0,
  ATOMIC: 1,
} as const;

const AT_RULE_TIER = {
  LAYER: 0,
  NONE: 1,
  MEDIA: 2,
  SUPPORTS: 3,
  OTHER: 4,
} as const;

const LAYER_ORDER: Record<string, number> = {
  global: 0,
  theme: 1,
  composition: 2,
  block: 3,
};

const DEFAULT_LAYER_ORDER = 4;

const SELECTOR_TIER = {
  BASE: 0,
  COMBINATOR_OR_PSEUDO_ELEMENT: 1,
  OTHER_PSEUDO_CLASS: 2,
  LVHA_PSEUDO_CLASS: 3,
} as const;

const AT_RULE_TIERS: ReadonlyArray<readonly [prefix: string, tier: number]> = [
  ["@layer", AT_RULE_TIER.LAYER],
  ["@media", AT_RULE_TIER.MEDIA],
  ["@supports", AT_RULE_TIER.SUPPORTS],
];

const PSEUDO_CLASS_PATTERN = /(?<!:):([a-zA-Z-]+)(?:\([^)]*\))?/g;

const PSEUDO_CLASS_ORDER: Record<string, number> = {
  link: 0,
  visited: 1,
  "focus-within": 2,
  hover: 3,
  focus: 4,
  "focus-visible": 5,
  active: 6,
};

export interface RuleSortKey {
  originTier: number;
  atRuleTier: number;
  layerOrder: number;
  nestedAtRuleCount: number;
  selectorTier: number;
  pseudoOrder: number;
}

export interface StyleRuleInput {
  property: string;
  value: string | number | Array<string | number>;
  selector?: string;
  atRules?: readonly string[];
  classPrefix?: string;
}

function validateRuleInput(input: StyleRuleInput): void {
  if (!input.property.trim()) {
    throw new Error("StyleRule: property name must not be empty");
  }

  if (Array.isArray(input.value) && input.value.length === 0) {
    throw new Error(
      `StyleRule: fallback array for "${input.property}" must not be empty`
    );
  }
}

function normalizeRuleValue(
  value: StyleRuleInput["value"]
): StyleRuleInput["value"] {
  return Array.isArray(value) ? [...value].reverse() : value;
}

function formatDeclarations(
  cssProperty: string,
  value: StyleRuleInput["value"]
): string {
  if (Array.isArray(value)) {
    return value.map((item) => `${cssProperty}:${item};`).join("");
  }
  return `${cssProperty}:${String(value)};`;
}

function buildHashInput(
  selector: CssSelector,
  atRules: readonly string[],
  value: StyleRuleInput["value"]
): string {
  const serializedValue = String(value);
  if (selector.value || atRules.length > 0) {
    return `${atRules.join("")}${selector.value}:${serializedValue}`;
  }
  return serializedValue;
}

function wrapWithAtRules(css: string, atRules: readonly string[]): string {
  let wrapped = css;
  for (let i = atRules.length - 1; i >= 0; i--) {
    wrapped = `${atRules[i]}{${wrapped}}`;
  }
  return wrapped;
}

function findMaxLvhaOrder(pseudoMatches: IterableIterator<RegExpMatchArray>): number {
  let maxOrder = -1;
  for (const match of pseudoMatches) {
    const name = match[1];
    if (name !== undefined && name in PSEUDO_CLASS_ORDER) {
      const order = PSEUDO_CLASS_ORDER[name]!;
      if (order > maxOrder) {
        maxOrder = order;
      }
    }
  }
  return maxOrder;
}

export class StyleRule {
  public readonly hash: string;
  public readonly selector: string;
  public readonly atRules: readonly string[];
  private readonly renderedCss: string;

  private constructor(
    hashValue: string,
    renderedCss: string,
    selector: string,
    atRules: readonly string[]
  ) {
    this.hash = hashValue;
    this.renderedCss = renderedCss;
    this.selector = selector;
    this.atRules = atRules;
  }

  static create(input: StyleRuleInput): StyleRule {
    validateRuleInput(input);

    const cssProperty = kebabize(input.property);
    const selector = CssSelector.fromRaw(input.selector ?? "");
    const atRules = input.atRules ?? [];
    const normalizedValue = normalizeRuleValue(input.value);

    const declarations = formatDeclarations(cssProperty, normalizedValue);
    const hashInput = buildHashInput(selector, atRules, normalizedValue);
    const prefix = input.classPrefix ?? "vpr-";
    const ruleHash = `${prefix}${hash(cssProperty, hashInput)}`;

    const baseRule = `${selector.formatForClass(ruleHash)}{${declarations}}`;
    const css = wrapWithAtRules(baseRule, atRules);

    return new StyleRule(ruleHash, css, selector.value, [...atRules]);
  }

  static fromTuple([ruleHash, css]: VaporRule): StyleRule {
    const { selector, atRules } = StyleRule.parseCssMetadata(ruleHash, css);
    return new StyleRule(ruleHash, css, selector, atRules);
  }

  private static parseCssMetadata(
    ruleHash: string,
    css: string
  ): { selector: string; atRules: string[] } {
    let remainingCss = css;
    const atRules: string[] = [];

    while (remainingCss.startsWith("@")) {
      const braceIndex = remainingCss.indexOf("{");
      if (braceIndex === -1) break;
      atRules.push(remainingCss.slice(0, braceIndex).trim());
      remainingCss = remainingCss.slice(braceIndex + 1);
    }

    const bodyBraceIndex = remainingCss.indexOf("{");
    const fullSelector =
      bodyBraceIndex === -1
        ? remainingCss
        : remainingCss.slice(0, bodyBraceIndex);
    const classSelector = `.${ruleHash}`;
    const selector = fullSelector.startsWith(classSelector)
      ? fullSelector.slice(classSelector.length)
      : fullSelector.replace(/^\.[^\s:[\]>+~]+/, "");

    return { selector, atRules };
  }

  toCss(): string {
    return this.renderedCss;
  }

  toTuple(): VaporRule {
    return [this.hash, this.renderedCss];
  }

  getSortKey(): RuleSortKey {
    const originTier = this.hash.includes("global-")
      ? RULE_ORIGIN_TIER.GLOBAL
      : RULE_ORIGIN_TIER.ATOMIC;
    const atRuleTier = StyleRule.getAtRuleTier(this.atRules);
    const layerOrder = StyleRule.getLayerOrder(this.atRules);
    const nestedAtRuleCount = this.atRules.length;
    const { selectorTier, pseudoOrder } = StyleRule.getSelectorSortKey(
      this.selector
    );

    return {
      originTier,
      atRuleTier,
      layerOrder,
      nestedAtRuleCount,
      selectorTier,
      pseudoOrder,
    };
  }

  private static getLayerOrder(atRules: readonly string[]): number {
    const outerAtRule = atRules[0];
    if (!outerAtRule || !outerAtRule.startsWith("@layer")) {
      return 0;
    }

    const layerName = outerAtRule.slice("@layer".length).trim();
    return LAYER_ORDER[layerName] ?? DEFAULT_LAYER_ORDER;
  }

  private static getAtRuleTier(atRules: readonly string[]): number {
    const outerAtRule = atRules[0];
    if (!outerAtRule) {
      return AT_RULE_TIER.NONE;
    }

    const match = AT_RULE_TIERS.find(([prefix]) =>
      outerAtRule.startsWith(prefix)
    );
    return match ? match[1] : AT_RULE_TIER.OTHER;
  }

  private static getSelectorSortKey(selector: string): {
    selectorTier: number;
    pseudoOrder: number;
  } {
    if (selector === "") {
      return { selectorTier: SELECTOR_TIER.BASE, pseudoOrder: 0 };
    }

    const pseudoMatches = Array.from(selector.matchAll(PSEUDO_CLASS_PATTERN));
    if (pseudoMatches.length === 0) {
      return {
        selectorTier: SELECTOR_TIER.COMBINATOR_OR_PSEUDO_ELEMENT,
        pseudoOrder: 0,
      };
    }

    const maxLvhaOrder = findMaxLvhaOrder(pseudoMatches.values());
    if (maxLvhaOrder >= 0) {
      return {
        selectorTier: SELECTOR_TIER.LVHA_PSEUDO_CLASS,
        pseudoOrder: maxLvhaOrder,
      };
    }

    return {
      selectorTier: SELECTOR_TIER.OTHER_PSEUDO_CLASS,
      pseudoOrder: 0,
    };
  }

  static compare(a: StyleRule, b: StyleRule): number {
    const keyA = a.getSortKey();
    const keyB = b.getSortKey();

    if (keyA.originTier !== keyB.originTier) {
      return keyA.originTier - keyB.originTier;
    }
    if (keyA.atRuleTier !== keyB.atRuleTier) {
      return keyA.atRuleTier - keyB.atRuleTier;
    }
    if (keyA.layerOrder !== keyB.layerOrder) {
      return keyA.layerOrder - keyB.layerOrder;
    }
    if (keyA.nestedAtRuleCount !== keyB.nestedAtRuleCount) {
      return keyA.nestedAtRuleCount - keyB.nestedAtRuleCount;
    }
    if (keyA.selectorTier !== keyB.selectorTier) {
      return keyA.selectorTier - keyB.selectorTier;
    }
    return keyA.pseudoOrder - keyB.pseudoOrder;
  }
}
