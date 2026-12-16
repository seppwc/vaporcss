import type { Plugin } from "vite";
import type { VaporPluginOptions } from "@vaporcss/babel-plugin";
import { ViteVaporAdapter } from "./adapter/vite-vapor-adapter";

export default function VaporVitePlugin(
  options: VaporPluginOptions = {}
): Plugin[] {
  const fileName = options.fileName ?? "vapor.css";
  const adapter = new ViteVaporAdapter(options);

  return [
    {
      name: "vaporcss:global:transform",
      enforce: "pre",
      configureServer(server) {
        adapter.onConfigureServer(server);
      },
      buildStart() {
        adapter.onBuildStart();
      },
      resolveId(id: string) {
        return adapter.onResolveId(id);
      },
      transform(inputCode: string, id: string) {
        return adapter.onTransform(inputCode, id);
      },
    },
    {
      name: "vaporcss:global:serve",
      apply: "serve",
      load(id: string) {
        return adapter.onLoad(id);
      },
    },
    {
      name: "vaporcss:global:build",
      apply: "build",
      generateBundle(_options, bundle) {
        const css = adapter.onGenerateBundle(bundle);
        if (!css) return;

        this.emitFile({
          type: "asset",
          fileName,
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
                href: `/${fileName}`,
              },
            },
          ],
        };
      },
    },
  ];
}
