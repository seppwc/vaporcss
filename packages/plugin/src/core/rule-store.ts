import {
  StylesheetCollector,
  type CssDeadCodeFilter,
  type CssPostProcessor,
  type StyleRule,
  type VaporRule,
} from "@vaporcss/core";

export class RuleStore {
  private readonly collector = new StylesheetCollector();
  private readonly listeners = new Set<() => void>();

  reset(): void {
    this.collector.reset();
  }

  update(id: string, rules: readonly (StyleRule | VaporRule)[]): void {
    this.collector.updateModule(id, rules);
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

  compile(
    postProcessor?: CssPostProcessor,
    filename?: string,
    filter?: CssDeadCodeFilter
  ): string {
    return this.collector.compile(postProcessor, filename, filter);
  }
}
