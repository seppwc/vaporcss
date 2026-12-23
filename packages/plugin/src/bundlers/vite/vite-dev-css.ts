import type { UnpluginOptions } from "unplugin";
import type { ViteDevServer } from "vite";
import type { HookProvider } from "../../core/hook-provider";
import type { RuleStore } from "../../core/rule-store";

const VAPOR_VIRTUAL_ID = "virtual:vapor-dev.css";
const RESOLVED_VIRTUAL_ID = `\0${VAPOR_VIRTUAL_ID}`;
const DEFAULT_WARMUP_CLIENT_FILES = [
  "./index.html",
  "./src/**/*.{js,jsx,ts,tsx,mjs,mts}",
];
const MODULE_SCRIPT_TAG_RE = /<script\b([^>]*)>/gi;
const TYPE_MODULE_RE = /\btype\s*=\s*["']module["']/i;
const SRC_ATTR_RE = /\bsrc\s*=\s*["']([^"']+)["']/i;

function extractModuleScriptUrls(html: string, base: string): string[] {
  const urls: string[] = [];
  for (const match of html.matchAll(MODULE_SCRIPT_TAG_RE)) {
    const attrs = match[1];
    if (!attrs || !TYPE_MODULE_RE.test(attrs)) continue;
    const srcMatch = SRC_ATTR_RE.exec(attrs);
    const rawSrc = srcMatch?.[1];
    if (!rawSrc || /^([a-z]+:)?\/\//i.test(rawSrc)) continue;
    const withoutBase =
      base && rawSrc.startsWith(`${base}/`)
        ? rawSrc.slice(base.length)
        : rawSrc;
    const normalized = withoutBase.startsWith("/")
      ? withoutBase
      : `/${withoutBase}`;
    if (!normalized.startsWith("/@")) {
      urls.push(normalized);
    }
  }
  return urls;
}

export class ViteDevCss implements HookProvider {
  private server: ViteDevServer | undefined;
  private storeVersion = 0;
  private servedVersion = -1;

  constructor(
    private readonly ruleStore: RuleStore,
    private readonly fileName: string
  ) {
    this.ruleStore.onChange(() => {
      this.storeVersion += 1;
      this.invalidateAndReload();
    });
  }

  private invalidateAndReload(): void {
    if (!this.server) return;
    const mod = this.server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_ID);
    if (!mod) return;
    this.server.moduleGraph.invalidateModule(mod);
    if (typeof this.server.reloadModule === "function") {
      void this.server.reloadModule(mod);
    }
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
          config(config) {
            if (config.server?.warmup?.clientFiles?.length) {
              return;
            }
            return {
              server: {
                warmup: {
                  clientFiles: DEFAULT_WARMUP_CLIENT_FILES,
                },
              },
            };
          },
          configureServer: (server) => {
            this.server = server;
            if (typeof server.ws?.on === "function") {
              server.ws.on("connection", () => {
                if (
                  this.servedVersion !== -1 &&
                  this.storeVersion > this.servedVersion
                ) {
                  this.invalidateAndReload();
                }
              });
            }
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
            this.servedVersion = this.storeVersion;
            return {
              code: this.ruleStore.compile(),
              map: { mappings: "" },
            };
          }
          return undefined;
        },
        vite: {
          apply: "serve",
          transformIndexHtml: (html, ctx) => {
            const base = (ctx.server?.config.base ?? "/").replace(/\/$/, "");
            const result = {
              html,
              tags: [
                {
                  tag: "script",
                  attrs: {
                    type: "module",
                    src: `${base}/@id/__x00__${VAPOR_VIRTUAL_ID}`,
                  },
                  injectTo: "body" as const,
                },
              ],
            };

            const entryUrls = extractModuleScriptUrls(html, base);
            if (
              entryUrls.length > 0 &&
              typeof ctx.server?.warmupRequest === "function"
            ) {
              const server = ctx.server;
              return Promise.all(
                entryUrls.map((url) => server.warmupRequest(url))
              ).then(() => result);
            }

            return result;
          },
        },
      },
    ];
  }
}
