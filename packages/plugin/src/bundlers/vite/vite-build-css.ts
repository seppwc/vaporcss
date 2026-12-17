import type { UnpluginOptions } from "unplugin";
import type { VaporContext } from "../../core/context";
import { CssEmitter } from "../../core/css-emitter";
import type { HookProvider } from "../../core/hook-provider";

export class ViteBuildCss implements HookProvider {
  constructor(
    private readonly ctx: VaporContext,
    private readonly emitter: CssEmitter = new CssEmitter(
      ctx.renderer,
      ctx.fileName
    )
  ) {}

  hooks(): UnpluginOptions[] {
    const fileName = this.ctx.fileName;

    return [
      {
        name: "vaporcss:global:build",
        vite: {
          apply: "build",
          generateBundle: this.emitter.handler(),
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
