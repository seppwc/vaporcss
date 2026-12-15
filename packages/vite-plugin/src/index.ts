import type { Plugin, ViteDevServer } from "vite";
import {
  compileStyleRules,
  transformVaporModule,
  type StyleRulesMap,
  type VaporPluginOptions,
} from "@vaporcss/babel-plugin";

const VAPOR_VIRTUAL_ID = "virtual:vapor-dev.css";
const RESOLVED_VIRTUAL_ID = `\0${VAPOR_VIRTUAL_ID}`;

export default function VaporVitePlugin(
  options: VaporPluginOptions = {}
): Plugin[] {
  const styleRules: StyleRulesMap = {};
  let server: ViteDevServer | undefined;

  return [
    {
      name: "vaporcss:global:transform",
      enforce: "pre",
      configureServer(_server) {
        server = _server;
      },
      buildStart() {
        for (const key of Object.keys(styleRules)) {
          delete styleRules[key];
        }
      },
      resolveId(id: string) {
        if (id === "vapor.css" || id === VAPOR_VIRTUAL_ID) {
          return RESOLVED_VIRTUAL_ID;
        }
      },
      async transform(inputCode: string, id: string) {
        const result = await transformVaporModule(inputCode, id, options);

        if (!result) {
          return null;
        }

        if (result.rules.length > 0) {
          styleRules[id] = result.rules;
        } else {
          delete styleRules[id];
        }

        if (server) {
          const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_ID);
          if (mod) {
            server.moduleGraph.invalidateModule(mod);
          }
        }

        return {
          code: result.code,
          map: result.map,
          meta: result.metadata,
        };
      },
    },
    {
      name: "vaporcss:global:serve",
      apply: "serve",
      load(id: string) {
        if (id === RESOLVED_VIRTUAL_ID) {
          return {
            code: compileStyleRules(styleRules),
            map: { mappings: "" },
          };
        }
      },
    },
    {
      name: "vaporcss:global:build",
      apply: "build",
      generateBundle() {
        const css = compileStyleRules(styleRules);
        if (!css) return;

        this.emitFile({
          type: "asset",
          fileName: "vapor.css",
          source: css,
        });
      },
      transformIndexHtml(html) {
        return {
          html,
          tags: [
            {
              tag: "link",
              attrs: {
                rel: "stylesheet",
                href: "/vapor.css",
              },
            },
          ],
        };
      },
    },
  ];
}
