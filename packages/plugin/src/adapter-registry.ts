import { RollupAdapter } from "./bundlers/rollup/rollup.adapter";
import { TransformOnlyAdapter } from "./bundlers/transform-only.adapter";
import { ViteAdapter } from "./bundlers/vite/vite.adapter";
import type { AdapterFactory } from "./core/bundler-adapter";

const ADAPTERS = {
  vite: ViteAdapter,
  rollup: RollupAdapter,
  rolldown: RollupAdapter,
  webpack: TransformOnlyAdapter,
  rspack: TransformOnlyAdapter,
  esbuild: TransformOnlyAdapter,
} satisfies Record<string, AdapterFactory>;

export type SupportedBundler = keyof typeof ADAPTERS;

export class AdapterRegistry {
  static resolve(framework: string): AdapterFactory {
    if (!Object.hasOwn(ADAPTERS, framework)) {
      throw new Error(`vaporcss: unsupported bundler "${framework}"`);
    }
    return ADAPTERS[framework as SupportedBundler];
  }
}
