import { StyleRule, type VaporRule } from "../rules/style-rule";

export type StyleRulesMap = Record<string, VaporRule[]>;

export class Stylesheet {
  private readonly rulesByHash = new Map<string, StyleRule>();

  static fromRules(rules: Iterable<StyleRule>): Stylesheet {
    const stylesheet = new Stylesheet();
    stylesheet.addRules(rules);
    return stylesheet;
  }

  addRule(rule: StyleRule): void {
    if (!this.rulesByHash.has(rule.hash)) {
      this.rulesByHash.set(rule.hash, rule);
    }
  }

  addRules(rules: Iterable<StyleRule>): void {
    for (const rule of rules) {
      this.addRule(rule);
    }
  }

  hasRule(ruleHash: string): boolean {
    return this.rulesByHash.has(ruleHash);
  }

  getRules(): StyleRule[] {
    return Array.from(this.rulesByHash.values()).sort(StyleRule.compare);
  }

  toTuples(): VaporRule[] {
    return Array.from(this.rulesByHash.values()).map((rule) => rule.toTuple());
  }

  compile(): string {
    const sorted = this.getRules();
    if (sorted.length === 0) {
      return "";
    }
    return sorted.map((rule) => rule.toCss()).join("\n");
  }
}
