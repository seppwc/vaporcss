import type { UnpluginOptions } from "unplugin";
import type { ViteDevServer } from "vite";
import type { HookProvider } from "../../core/hook-provider";
import type { RuleStore } from "../../core/rule-store";

const VAPOR_VIRTUAL_ID = "virtual:vapor-dev.css";
const RESOLVED_VIRTUAL_ID = `\0${VAPOR_VIRTUAL_ID}`;

export class ViteDevCss implements HookProvider {
  private server: ViteDevServer | undefined;

  constructor(
    private readonly ruleStore: RuleStore,
    private readonly fileName: string
  ) {
    this.ruleStore.onChange(() => {
      if (!this.server) return;
      const mod = this.server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_ID);
      if (mod) {
        this.server.moduleGraph.invalidateModule(mod);
      }
    });
  }

  hooks(): UnpluginOptions[] {
    return [
      {
        name: "vaporcss:global:resolve",
        resolveId: (id) => {
          if (
            id === this.fileName ||
            id === "vapor.css" ||
            id === VAPOR_VIRTUAL_ID
          ) {
            return RESOLVED_VIRTUAL_ID;
          }
          return undefined;
        },
        vite: {
          configureServer: (server) => {
            this.server = server;
          },
        },
      },
      {
        name: "vaporcss:global:serve",
        load: (id) => {
          if (id === RESOLVED_VIRTUAL_ID) {
            return {
              code: this.ruleStore.compile(),
              map: { mappings: "" },
            };
          }
          return undefined;
        },
        vite: {
          apply: "serve",
        },
      },
    ];
  }
}
