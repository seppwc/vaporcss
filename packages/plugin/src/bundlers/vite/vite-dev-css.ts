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
        if (typeof this.server.reloadModule === "function") {
          void this.server.reloadModule(mod);
        }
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
          apply: "serve",
          configureServer: (server) => {
            this.server = server;
            if (!server.middlewares) return;
            const base = (server.config?.base ?? "/").replace(/\/$/, "");
            const cssPath = `${base}/${this.fileName}`;
            server.middlewares.use((req, res, next) => {
              const url = req.url?.split("?")[0];
              if (
                (req.method === "GET" || req.method === "HEAD") &&
                url === cssPath
              ) {
                res.statusCode = 200;
                res.setHeader("Content-Type", "text/css");
                res.end(
                  req.method === "HEAD" ? undefined : this.ruleStore.compile()
                );
                return;
              }
              next();
            });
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
          transformIndexHtml(html, ctx) {
            const base = (ctx.server?.config.base ?? "/").replace(/\/$/, "");
            return {
              html,
              tags: [
                {
                  tag: "script",
                  attrs: {
                    type: "module",
                    src: `${base}/@id/__x00__${VAPOR_VIRTUAL_ID}`,
                  },
                  injectTo: "body",
                },
              ],
            };
          },
        },
      },
    ];
  }
}
