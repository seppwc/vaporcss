import type { UnpluginOptions } from "unplugin";
import type { VaporContext } from "../../core/context";
import { CssEmitter, type AssetEmitContext } from "../../core/css-emitter";
import { extractBundleSources } from "../../core/css-renderer";
import type { HookProvider } from "../../core/hook-provider";
import type { EarlierBuild, VaporOutputBundle } from "../../core/renderer";

/** Vite 6 and later tell plugins which environment they build. Vite 5 does not. */
interface ViteEmitContext extends AssetEmitContext {
  environment?: { name: string; config: { consumer: "client" | "server" } };
}

export class ViteBuildCss implements HookProvider {
  private readonly serverBuilds = new Map<string, EarlierBuild>();

  constructor(
    private readonly ctx: VaporContext,
    private readonly emitter: CssEmitter = new CssEmitter(
      ctx.renderer,
      ctx.fileName
    )
  ) {}

  /**
   * Frameworks such as Astro render pages with a server bundle that they delete
   * afterwards, so the client build also has to write the styles of the server
   * builds that ran before it.
   */
  private emitCss(context: ViteEmitContext, bundle: VaporOutputBundle): void {
    const { environment } = context;
    if (environment?.config.consumer !== "server") {
      this.emitter.emit(context, bundle, [...this.serverBuilds.values()]);
      return;
    }

    this.emitter.emit(context, bundle);
    this.serverBuilds.set(environment.name, {
      rules: this.ctx.ruleStore.snapshot(),
      sources: extractBundleSources(bundle, this.ctx.fileName),
    });
  }

  hooks(): UnpluginOptions[] {
    const fileName = this.ctx.fileName;
    const emitCss = this.emitCss.bind(this);

    return [
      {
        name: "vaporcss:global:build",
        vite: {
          apply: "build",
          generateBundle(_options, bundle) {
            emitCss(this, bundle);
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
}
