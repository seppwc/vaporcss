import { transformAsync } from "@babel/core";
import type { Plugin, Update, ViteDevServer } from "vite";
import VaporCSSPlugin from "@vaporcss/babel-plugin";

const VAPOR_VIRTUAL_ID = "virtual:vapor-dev.css";
const StyleRules: Record<string, string> = {};

async function compileStyles(): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const rules = Object.values(StyleRules).flat();

      if (rules.length === 0) {
        return "";
      }

      const css = Array.from(
        new Set(rules.filter(Boolean).map((rule) => rule[1]))
      ).join("\n");

      return resolve(css);
    }, 100);
  });
}

export default function VaporVitePlugin(): Plugin[] {
  const importSources = ["vaporcss"];
  let server: ViteDevServer
  return [
    {
      name: "vaporcss:global:transform",
      enforce: "pre",
      configureServer(_server) {
        server = _server;

        server.hot.on("update", (ids: string[]) => {
          server.hot.send({
            type: "update",
            updates: Array.from(ids).map((id) => {

              if (id !== VAPOR_VIRTUAL_ID) return null

              const mod = server.moduleGraph.getModuleById(id);

              if (!mod) return null;

              server.reloadModule(mod)

              return {
                acceptedPath: mod.url,
                path: mod.url,
                type: "js-update",
              } as Update;
            }).filter((e)=> e !== null) as Update[],
          });
        });
      },
      buildStart() {

      },
      resolveId(id: string) {
        if (id === "vapor.css") {
          return { id: VAPOR_VIRTUAL_ID, external: true };
        }
      },

      async transform(inputCode: string, id: string) {
        if (
          !Array.from(importSources).some(
            (importName) =>
              inputCode.includes(`"${importName}"`) ||
              inputCode.includes(`'${importName}'`)
          )
        ) {
          return;
        }


        const result = await transformAsync(inputCode, {
          babelrc: false,
          filename: id,
          plugins: ["@babel/plugin-syntax-jsx", VaporCSSPlugin],
        });

        if (result == null) {
          console.warn("vaporcss: transformAsync returned null");
          return { code: "" };
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { code, map, metadata } = result as any;

        if (code == null) {
          console.warn("vaporcss: transformAsync returned null");
          return { code: "" };
        }

        if (!metadata) return { code: "" };

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if ((metadata as any).vaporcss.rules.length > 0) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const rules = (metadata as any).vaporcss.rules;
          StyleRules[id] = rules;
        }
 
        const hmr = `\n(async function(){try {await import.meta.hot.send('update', ['${VAPOR_VIRTUAL_ID}']);} catch(e){}})()`;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return { code: code + hmr, map, meta: metadata as any };
      },
    },
    {
      name: "vaporcss:global:serve",
      apply: "serve",
      async load(id) {
        if (id === VAPOR_VIRTUAL_ID) {
          const css = await compileStyles();
          return {
            code: css,
            map: {
              mappings: "",
            },
          };
        }
      },

    },
    {
      name: "vaporcss:global:build",
      apply: "build",
      async generateBundle(){
        const css = await compileStyles();
        this.emitFile({
          type: "asset",
          fileName: "vapor.css",
          source: css
        })
      },
      transformIndexHtml(html){
        return {
          html,
          tags: [
            {
              tag: "link",
              attrs: {
                type: "text/css",
                src: "/vapor.css",
              },
            }
          ]
        }
      }
    },
  ];
}
