import type { ViteDevServer } from "vite";
import {
  createCssPostProcessor,
  StylesheetCollector,
  transformVaporModule,
  type VaporPluginOptions,
} from "@vaporcss/babel-plugin";

const VAPOR_VIRTUAL_ID = "virtual:vapor-dev.css";
const RESOLVED_VIRTUAL_ID = `\0${VAPOR_VIRTUAL_ID}`;

export class ViteVaporAdapter {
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
    if (id === this.fileName || id === "vapor.css" || id === VAPOR_VIRTUAL_ID) {
      return RESOLVED_VIRTUAL_ID;
    }
    return undefined;
  }

  async onTransform(inputCode: string, id: string) {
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

  onGenerateBundle(): string | null {
    const css = this.collector.compile(
      createCssPostProcessor(this.options),
      this.fileName
    );
    return css || null;
  }
}
