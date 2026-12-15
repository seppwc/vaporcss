import { StyleRule, type VaporRule } from "../styles/style-rule";

export type StyleRulesMap = Record<string, VaporRule[]>;

export class Stylesheet {
  private readonly rulesByHash = new Map<string, StyleRule>();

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

export class StylesheetCollector {
  private readonly moduleRules = new Map<string, readonly StyleRule[]>();

  reset(): void {
    this.moduleRules.clear();
  }

  updateModule(id: string, rules: readonly (StyleRule | VaporRule)[]): void {
    if (rules.length === 0) {
      this.moduleRules.delete(id);
      return;
    }

    const domainRules = rules.map((rule) =>
      rule instanceof StyleRule ? rule : StyleRule.fromTuple(rule)
    );
    this.moduleRules.set(id, domainRules);
  }

  removeModule(id: string): void {
    this.moduleRules.delete(id);
  }

  compile(): string {
    if (this.moduleRules.size === 0) {
      return "";
    }

    const stylesheet = new Stylesheet();
    for (const rules of this.moduleRules.values()) {
      stylesheet.addRules(rules);
    }

    return stylesheet.compile();
  }
}
