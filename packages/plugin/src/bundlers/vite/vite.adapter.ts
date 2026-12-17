import type { UnpluginOptions } from "unplugin";
import type { BundlerAdapter } from "../../core/bundler-adapter";
import type { VaporContext } from "../../core/context";
import { composeHooks, type HookProvider } from "../../core/hook-provider";
import { ViteBuildCss } from "./vite-build-css";
import { ViteDevCss } from "./vite-dev-css";

export class ViteAdapter implements BundlerAdapter {
  constructor(private readonly parts: HookProvider[]) {}

  static create(ctx: VaporContext): ViteAdapter {
    return new ViteAdapter([
      new ViteDevCss(ctx.ruleStore, ctx.fileName),
      new ViteBuildCss(ctx),
    ]);
  }

  hooks(): UnpluginOptions[] {
    return composeHooks(this.parts);
  }
}
