import type { EarlierBuild, Renderer, VaporOutputBundle } from "./renderer";

export interface AssetEmitContext {
  emitFile(file: { type: "asset"; fileName: string; source: string }): void;
}

export class CssEmitter {
  constructor(
    private readonly renderer: Renderer,
    private readonly fileName: string
  ) {}

  emit(
    context: AssetEmitContext,
    bundle: VaporOutputBundle,
    earlierBuilds: readonly EarlierBuild[] = []
  ): void {
    const css = this.renderer.render(bundle, earlierBuilds);
    if (!css) return;

    context.emitFile({
      type: "asset",
      fileName: this.fileName,
      source: css,
    });
  }

  handler(): (
    this: AssetEmitContext,
    _options: unknown,
    bundle: VaporOutputBundle
  ) => void {
    const emitter = this;
    return function generateBundle(_options, bundle) {
      emitter.emit(this, bundle);
    };
  }
}
