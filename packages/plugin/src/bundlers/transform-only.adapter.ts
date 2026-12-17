import type { UnpluginOptions } from "unplugin";
import type { BundlerAdapter } from "../core/bundler-adapter";

export class TransformOnlyAdapter implements BundlerAdapter {
  static create(): TransformOnlyAdapter {
    return new TransformOnlyAdapter();
  }

  hooks(): UnpluginOptions[] {
    return [];
  }
}
