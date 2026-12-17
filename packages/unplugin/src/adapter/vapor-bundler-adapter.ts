import type { TransformResult } from "rollup";
import type { ViteDevServer } from "vite";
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

const VAPOR_VIRTUAL_ID = "virtual:vapor-dev.css";
const RESOLVED_VIRTUAL_ID = `\0${VAPOR_VIRTUAL_ID}`;

export class VaporBundlerAdapter {
  private readonly collector = new StylesheetCollector();
  private readonly fileName: string;
  private server: ViteDevServer | undefined;

  constructor(private readonly options: VaporPluginOptions = {}) {
    this.fileName = options.fileName ?? "vapor.css";
  }

  onConfigureServer(server: ViteDevServer): void {
    this.server = server;
  }

  onBuildStart(): void {
    this.collector.reset();
  }

  onResolveId(id: string): string | undefined {
    if (
      id === this.fileName ||
      id === "vapor.css" ||
      id === VAPOR_VIRTUAL_ID
    ) {
      return RESOLVED_VIRTUAL_ID;
    }
    return undefined;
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

    if (this.server) {
      const mod = this.server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_ID);
      if (mod) {
        this.server.moduleGraph.invalidateModule(mod);
      }
    }

    return {
      code: result.code,
      map: result.map,
      meta: result.metadata,
    };
  }

  onLoad(id: string) {
    if (id === RESOLVED_VIRTUAL_ID) {
      return {
        code: this.collector.compile(),
        map: { mappings: "" },
      };
    }
    return undefined;
  }

  onGenerateBundle(bundle?: VaporOutputBundle): string | null {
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

    const css = this.collector.compile(
      createCssPostProcessor(this.options),
      this.fileName,
      filter
    );
    return css || null;
  }
}
