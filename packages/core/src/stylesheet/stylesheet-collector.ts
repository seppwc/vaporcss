import { StyleRule, type VaporRule } from "../rules/style-rule";
import type { CssPostProcessor } from "./css-post-processor";
import { Stylesheet } from "./stylesheet";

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

  compile(postProcessor?: CssPostProcessor, filename?: string): string {
    if (this.moduleRules.size === 0) {
      return "";
    }

    const stylesheet = new Stylesheet();
    for (const rules of this.moduleRules.values()) {
      stylesheet.addRules(rules);
    }

    const css = stylesheet.compile();
    if (!css || !postProcessor) {
      return css;
    }

    return postProcessor.process(css, filename);
  }
}
