import type { UnpluginInstance, UnpluginOptions } from "unplugin";
import type { VaporPluginOptions } from "@vaporcss/core";
import { BundlerAdapter } from "../bundler/bundler.adapter";
import type {
  VaporBundlerAdapter,
  VaporOutputBundle,
} from "../bundler/vapor-bundler.adapter";

type VitePlugin = ReturnType<
  UnpluginInstance<VaporPluginOptions | undefined>["vite"]
>;

export class ViteAdapter extends BundlerAdapter<VitePlugin> {
  createUnpluginOptions(core: VaporBundlerAdapter): UnpluginOptions[] {
    const fileName = this.fileName;

    return [
      {
        name: "vaporcss:global:transform",
        enforce: "pre",
        buildStart() {
          core.onBuildStart();
        },
        resolveId(id) {
          return core.onResolveId(id);
        },
        transform(inputCode, id) {
          return core.onTransform(inputCode, id);
        },
        vite: {
          configureServer(server) {
            core.onConfigureServer(server);
          },
        },
      },
      {
        name: "vaporcss:global:serve",
        load(id) {
          return core.onLoad(id);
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
            const css = core.onGenerateBundle(bundle as VaporOutputBundle);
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

  protected invokeUnplugin(
    unplugin: UnpluginInstance<VaporPluginOptions | undefined>
  ): VitePlugin {
    return unplugin.vite(this.options);
  }
}
