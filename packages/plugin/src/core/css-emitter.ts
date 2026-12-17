import type { Renderer, VaporOutputBundle } from "./renderer";

export interface AssetEmitContext {
  emitFile(file: { type: "asset"; fileName: string; source: string }): void;
}

export class CssEmitter {
  constructor(
    private readonly renderer: Renderer,
    private readonly fileName: string
  ) {}

  handler(): (
    this: AssetEmitContext,
    _options: unknown,
    bundle: VaporOutputBundle
  ) => void {
    const { renderer, fileName } = this;
    return function generateBundle(_options, bundle) {
      const css = renderer.render(bundle);
      if (!css) return;

      this.emitFile({
        type: "asset",
        fileName,
        source: css,
      });
    };
  }
}
