import type { UnpluginInstance } from "unplugin";
import type { VaporPluginOptions } from "@vaporcss/core";
import { EsbuildAdapter } from "./domain/esbuild/esbuild.adapter";
import { RolldownAdapter } from "./domain/rolldown/rolldown.adapter";
import { RollupAdapter } from "./domain/rollup/rollup.adapter";
import { RspackAdapter } from "./domain/rspack/rspack.adapter";
import { ViteAdapter } from "./domain/vite/vite.adapter";
import { WebpackAdapter } from "./domain/webpack/webpack.adapter";
import { BundlerAdapter } from "./domain/bundler/bundler.adapter";

type UnpluginTargets = UnpluginInstance<VaporPluginOptions | undefined>;

export interface AdapterPluginMap {
  vite: ReturnType<UnpluginTargets["vite"]>;
  rollup: ReturnType<UnpluginTargets["rollup"]>;
  rolldown: ReturnType<UnpluginTargets["rolldown"]>;
  esbuild: ReturnType<UnpluginTargets["esbuild"]>;
  webpack: ReturnType<UnpluginTargets["webpack"]>;
  rspack: ReturnType<UnpluginTargets["rspack"]>;
}

type BundlerAdapterClass<TPlugin = unknown> = {
  new (options?: VaporPluginOptions): BundlerAdapter<TPlugin>;
  create(
    this: new (options?: VaporPluginOptions) => BundlerAdapter<TPlugin>
  ): (options?: VaporPluginOptions) => TPlugin;
};

const ADAPTER_REGISTRY = new Map<string, BundlerAdapterClass>([
  ["vite", ViteAdapter],
  ["rollup", RollupAdapter],
  ["rolldown", RolldownAdapter],
  ["esbuild", EsbuildAdapter],
  ["webpack", WebpackAdapter],
  ["rspack", RspackAdapter],
]);

export class AdapterFactory {
  static create<K extends keyof AdapterPluginMap>(
    target: K
  ): (options?: VaporPluginOptions) => AdapterPluginMap[K] {
    const Adapter = (ADAPTER_REGISTRY.get(target) ??
      RollupAdapter) as BundlerAdapterClass<AdapterPluginMap[K]>;
    return Adapter.create();
  }

  static createAdapter(
    framework: string,
    options: VaporPluginOptions = {}
  ): BundlerAdapter<unknown> {
    const Adapter = ADAPTER_REGISTRY.get(framework) ?? RollupAdapter;
    return new Adapter(options);
  }
}
