import {
  StylesheetCollector,
  type CssDeadCodeFilter,
  type CssPostProcessor,
  type StyleRule,
  type VaporRule,
} from "@vaporcss/core";

export type ModuleRules = ReadonlyMap<
  string,
  readonly (StyleRule | VaporRule)[]
>;

export class RuleStore {
  private readonly moduleRules = new Map<
    string,
    readonly (StyleRule | VaporRule)[]
  >();
  private readonly listeners = new Set<() => void>();

  reset(): void {
    this.moduleRules.clear();
  }

  update(id: string, rules: readonly (StyleRule | VaporRule)[]): void {
    this.moduleRules.set(id, rules);
    for (const listener of this.listeners) {
      listener();
    }
  }

  onChange(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  /** Copies the current rules, so that they outlive the next `reset`. */
  snapshot(): ModuleRules {
    return new Map(this.moduleRules);
  }

  compile(
    postProcessor?: CssPostProcessor,
    filename?: string,
    filter?: CssDeadCodeFilter,
    earlierRules: readonly ModuleRules[] = []
  ): string {
    const collector = new StylesheetCollector();
    for (const moduleRules of [...earlierRules, this.moduleRules]) {
      for (const [id, rules] of moduleRules) {
        collector.updateModule(id, rules);
      }
    }
    return collector.compile(postProcessor, filename, filter);
  }
}
