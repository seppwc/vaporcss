import {
  CssDeadCodeFilter,
  VaporOptions,
  type VaporPluginOptions,
} from "@vaporcss/core";
import { createCssPostProcessor } from "../lib/lightningcss-processor";
import type { Renderer, VaporOutputBundle } from "./renderer";
import type { RuleStore } from "./rule-store";

export function extractBundleSources(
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

export class CssRenderer implements Renderer {
  constructor(
    private readonly ruleStore: RuleStore,
    private readonly options: VaporPluginOptions,
    private readonly fileName: string
  ) {}

  render(bundle?: VaporOutputBundle): string | null {
    const resolved = VaporOptions.create(this.options);
    const filter = bundle
      ? CssDeadCodeFilter.fromSources(
          extractBundleSources(bundle, this.fileName),
          {
            classPrefix: resolved.classPrefix,
            themeVarPrefix: resolved.themeVarPrefix,
          }
        )
      : undefined;

    const css = this.ruleStore.compile(
      createCssPostProcessor(this.options),
      this.fileName,
      filter
    );
    return css || null;
  }
}
