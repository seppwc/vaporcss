import { CssSelector } from "./css-selector";
import { hash, kebabize } from "../primitives/hash";

export type VaporRule = [hash: string, css: string];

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
  atRuleTier: number;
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
    if (!input.property.trim()) {
      throw new Error("StyleRule: property name must not be empty");
    }

    if (Array.isArray(input.value) && input.value.length === 0) {
      throw new Error(
        `StyleRule: fallback array for "${input.property}" must not be empty`
      );
    }

    const key = kebabize(input.property);
    const selector = CssSelector.fromRaw(input.selector ?? "");
    const atRules = input.atRules ?? [];
    const orderedValue = Array.isArray(input.value)
      ? [...input.value].reverse()
      : input.value;

    const body = Array.isArray(orderedValue)
      ? orderedValue.map((item) => `${key}:${item};`).join("")
      : `${key}:${String(orderedValue)};`;

    const hashInput =
      selector.value || atRules.length > 0
        ? `${atRules.join("")}${selector.value}:${String(orderedValue)}`
        : String(orderedValue);

    const prefix = input.classPrefix ?? "vpr-";
    const ruleHash = `${prefix}${hash(key, hashInput)}`;

    let css = `${selector.formatForClass(ruleHash)}{${body}}`;
    for (let i = atRules.length - 1; i >= 0; i--) {
      css = `${atRules[i]}{${css}}`;
    }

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
    let rest = css;
    const atRules: string[] = [];

    while (rest.startsWith("@")) {
      const braceIdx = rest.indexOf("{");
      if (braceIdx === -1) break;
      atRules.push(rest.slice(0, braceIdx).trim());
      rest = rest.slice(braceIdx + 1);
    }

    const bodyBraceIdx = rest.indexOf("{");
    const fullSelector = bodyBraceIdx === -1 ? rest : rest.slice(0, bodyBraceIdx);
    const classPrefix = `.${ruleHash}`;
    const selector = fullSelector.startsWith(classPrefix)
      ? fullSelector.slice(classPrefix.length)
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
    let atRuleTier = 0;
    if (this.atRules.length > 0) {
      const outerAtRule = this.atRules[0]!;
      if (outerAtRule.startsWith("@media")) {
        atRuleTier = 1;
      } else if (outerAtRule.startsWith("@supports")) {
        atRuleTier = 2;
      } else {
        atRuleTier = 3;
      }
    }

    const { selectorTier, pseudoOrder } = StyleRule.getSelectorSortKey(
      this.selector
    );

    return { atRuleTier, selectorTier, pseudoOrder };
  }

  private static getSelectorSortKey(selector: string): {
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

  static compare(a: StyleRule, b: StyleRule): number {
    const keyA = a.getSortKey();
    const keyB = b.getSortKey();

    if (keyA.atRuleTier !== keyB.atRuleTier) {
      return keyA.atRuleTier - keyB.atRuleTier;
    }
    if (keyA.selectorTier !== keyB.selectorTier) {
      return keyA.selectorTier - keyB.selectorTier;
    }
    return keyA.pseudoOrder - keyB.pseudoOrder;
  }
}
