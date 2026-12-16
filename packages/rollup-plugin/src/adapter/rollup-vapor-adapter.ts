import type { TransformResult } from "rollup";
import {
  createCssPostProcessor,
  CssDeadCodeFilter,
  extractRulesFromMeta,
  StylesheetCollector,
  transformVaporModule,
  VaporOptions,
  type VaporPluginOptions,
} from "@vaporcss/babel-plugin";

export type VaporBundleEntry =
  | { type: "chunk"; code: string }
  | { type: "asset"; source: string | Uint8Array };

export type VaporOutputBundle = Record<string, VaporBundleEntry>;

function extractBundleSources(
  bundle: VaporOutputBundle,
  cssFileName: string
): string[] {
  const sources: string[] = [];
  for (const [entryName, entry] of Object.entries(bundle)) {
    if (entryName === cssFileName) continue;
    if (entry.type === "chunk") {
      sources.push(entry.code);
    } else if (typeof entry.source === "string") {
      sources.push(entry.source);
    }
  }
  return sources;
}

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

  onGenerateBundle(bundle?: VaporOutputBundle): string | null {
    const resolved = VaporOptions.create(this.options);
    const fileName = resolved.fileName;
    const filter = bundle
      ? CssDeadCodeFilter.fromSources(extractBundleSources(bundle, fileName), {
          classPrefix: resolved.classPrefix,
          themeVarPrefix: resolved.themeVarPrefix,
        })
      : undefined;

    const css = this.collector.compile(
      createCssPostProcessor(this.options),
      fileName,
      filter
    );
    return css || null;
  }
}
