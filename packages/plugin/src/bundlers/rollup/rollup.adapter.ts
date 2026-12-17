import type { UnpluginOptions } from "unplugin";
import type { BundlerAdapter } from "../../core/bundler-adapter";
import type { VaporContext } from "../../core/context";
import { CssEmitter } from "../../core/css-emitter";
import type { HookProvider } from "../../core/hook-provider";
import { CachedModuleRestorer } from "./cached-module-restorer";

export class RollupAdapter implements BundlerAdapter {
  constructor(
    private readonly emitter: CssEmitter,
    private readonly restorer: HookProvider
  ) {}

  static create(ctx: VaporContext): RollupAdapter {
    return new RollupAdapter(
      new CssEmitter(ctx.renderer, ctx.fileName),
      new CachedModuleRestorer(ctx.ruleStore)
    );
  }

  hooks(): UnpluginOptions[] {
    const bundleHooks = { generateBundle: this.emitter.handler() };
    return [
      {
        name: "vaporcss:rollup",
        rollup: bundleHooks,
        rolldown: bundleHooks,
      },
      ...this.restorer.hooks(),
    ];
  }
}
