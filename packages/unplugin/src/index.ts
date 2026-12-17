import { createUnplugin, type UnpluginOptions } from "unplugin";
import type { VaporPluginOptions } from "@vaporcss/babel-plugin";
import {
  VaporBundlerAdapter,
  type VaporOutputBundle,
} from "./adapter/vapor-bundler-adapter";

export {
  VaporBundlerAdapter,
  type VaporBundleEntry,
  type VaporOutputBundle,
} from "./adapter/vapor-bundler-adapter";

function createVitePlugins(options: VaporPluginOptions): UnpluginOptions[] {
  const adapter = new VaporBundlerAdapter(options);
  const fileName = options.fileName ?? "vapor.css";

  return [
    {
      name: "vaporcss:global:transform",
      enforce: "pre",
      buildStart() {
        adapter.onBuildStart();
      },
      resolveId(id) {
        return adapter.onResolveId(id);
      },
      transform(inputCode, id) {
        return adapter.onTransform(inputCode, id);
      },
      vite: {
        configureServer(server) {
          adapter.onConfigureServer(server);
        },
      },
    },
    {
      name: "vaporcss:global:serve",
      load(id) {
        return adapter.onLoad(id);
      },
      vite: {
        apply: "serve",
      },
    },
    {
      name: "vaporcss:global:build",
      vite: {
        apply: "build",
        generateBundle(_options, bundle) {
          const css = adapter.onGenerateBundle(bundle as VaporOutputBundle);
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
    },
  ];
}

function createBundlePlugin(
  options: VaporPluginOptions,
  framework: string
): UnpluginOptions {
  const adapter = new VaporBundlerAdapter(options);
  const fileName = options.fileName ?? "vapor.css";

  return {
    name: framework === "rollup" ? "rollup-plugin-vapor" : "vaporcss",
    buildStart() {
      adapter.onBuildStart();
    },
    transform(inputCode, id) {
      return adapter.onTransform(inputCode, id);
    },
    rollup: {
      shouldTransformCachedModule({ id, meta }) {
        adapter.onShouldTransformCachedModule(id, meta);
        return false;
      },
      generateBundle(_options, bundle) {
        const css = adapter.onGenerateBundle(bundle as VaporOutputBundle);
        if (!css) return;

        this.emitFile({
          fileName,
          source: css,
          type: "asset",
        });
      },
    },
    rolldown: {
      generateBundle(_options, bundle) {
        const css = adapter.onGenerateBundle(bundle as VaporOutputBundle);
        if (!css) return;

        this.emitFile({
          fileName,
          source: css,
          type: "asset",
        });
      },
    },
  };
}

export const vaporUnplugin = createUnplugin<VaporPluginOptions | undefined>(
  (options = {}, meta) => {
    if (meta.framework === "vite") {
      return createVitePlugins(options);
    }

    return createBundlePlugin(options, meta.framework);
  }
);
