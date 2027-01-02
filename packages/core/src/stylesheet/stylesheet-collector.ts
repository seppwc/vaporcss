import { StyleRule, type VaporRule } from "../rules/style-rule";
import type { CssPostProcessor } from "./css-post-processor";
import type { CssDeadCodeFilter } from "./css-dead-code-filter";
import { Stylesheet } from "./stylesheet";

function compareModuleIds(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/**
 * Collects the rules of every module. Modules are ordered by id when compiling,
 * because bundlers transform them in parallel and finish in a varying order.
 */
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

  compile(
    postProcessor?: CssPostProcessor,
    filename?: string,
    filter?: CssDeadCodeFilter
  ): string {
    if (this.moduleRules.size === 0) {
      return "";
    }

    const stylesheet = new Stylesheet();
    const moduleIds = Array.from(this.moduleRules.keys()).sort(
      compareModuleIds
    );
    for (const moduleId of moduleIds) {
      stylesheet.addRules(this.moduleRules.get(moduleId)!);
    }

    const finalStylesheet = filter
      ? Stylesheet.fromRules(filter.filter(stylesheet.getRules()))
      : stylesheet;

    const css = finalStylesheet.compile();
    if (!css || !postProcessor) {
      return css;
    }

    return postProcessor.process(css, filename);
  }
}
