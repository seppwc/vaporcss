import {
  createUnplugin,
  type UnpluginInstance,
  type UnpluginOptions,
} from "unplugin";
import type { VaporPluginOptions } from "@vaporcss/core";
import {
  VaporBundlerAdapter,
  type VaporOutputBundle,
} from "./vapor-bundler.adapter";

export abstract class BundlerAdapter<TPlugin> {
  protected readonly options: VaporPluginOptions;
  protected readonly fileName: string;

  constructor(options: VaporPluginOptions = {}) {
    this.options = options;
    this.fileName = options.fileName ?? "vapor.css";
  }

  protected createCoreAdapter(): VaporBundlerAdapter {
    return new VaporBundlerAdapter(this.options);
  }

  abstract createUnpluginOptions(
    core: VaporBundlerAdapter
  ): UnpluginOptions | UnpluginOptions[];

  protected abstract invokeUnplugin(
    unplugin: UnpluginInstance<VaporPluginOptions | undefined>
  ): TPlugin;

  protected build(): TPlugin {
    const instance = createUnplugin<VaporPluginOptions | undefined>(() =>
      this.createUnpluginOptions(this.createCoreAdapter())
    );
    return this.invokeUnplugin(instance);
  }

  static create<TPlugin>(
    this: new (options?: VaporPluginOptions) => BundlerAdapter<TPlugin>
  ): (options?: VaporPluginOptions) => TPlugin {
    return (options: VaporPluginOptions = {}) => new this(options).build();
  }
}

export abstract class StandardBundlerAdapter<
  TPlugin,
> extends BundlerAdapter<TPlugin> {
  protected readonly pluginName: string = "vaporcss";

  createUnpluginOptions(core: VaporBundlerAdapter): UnpluginOptions {
    return {
      name: this.pluginName,
      buildStart() {
        core.onBuildStart();
      },
      transform(inputCode, id) {
        return core.onTransform(inputCode, id);
      },
      ...this.createBundlerHooks(core),
    };
  }

  protected createBundlerHooks(
    _core: VaporBundlerAdapter
  ): Partial<UnpluginOptions> {
    return {};
  }

  protected emitCssAsset(
    emitFile: (file: {
      type: "asset";
      fileName: string;
      source: string;
    }) => void,
    core: VaporBundlerAdapter,
    bundle: unknown
  ): void {
    const css = core.onGenerateBundle(bundle as VaporOutputBundle);
    if (!css) return;

    emitFile({
      type: "asset",
      fileName: this.fileName,
      source: css,
    });
  }
}
