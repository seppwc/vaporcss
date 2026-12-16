import type { TransformResult } from "rollup";
import {
  createCssPostProcessor,
  extractRulesFromMeta,
  StylesheetCollector,
  transformVaporModule,
  type VaporPluginOptions,
} from "@vaporcss/babel-plugin";

export class RollupVaporAdapter {
  private readonly collector = new StylesheetCollector();

  constructor(private readonly options: VaporPluginOptions = {}) {}

  onBuildStart(): void {
    this.collector.reset();
  }

  onShouldTransformCachedModule(id: string, meta: unknown): void {
    const rules = extractRulesFromMeta(meta);
    if (rules) {
      this.collector.updateModule(id, rules);
    }
  }

  async onTransform(
    inputCode: string,
    id: string
  ): Promise<TransformResult | null> {
    const result = await transformVaporModule(inputCode, id, this.options);

    if (!result) {
      return null;
    }

    this.collector.updateModule(id, result.rules);

    return {
      code: result.code,
      map: result.map,
      meta: result.metadata,
    };
  }

  onGenerateBundle(): string | null {
    const css = this.collector.compile(
      createCssPostProcessor(this.options),
      this.options.fileName ?? "vapor.css"
    );
    return css || null;
  }
}
