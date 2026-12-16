import { createRequire } from "node:module";
import {
  VaporOptions,
  type CssPostProcessor,
  type LightningCssOptions,
  type VaporPluginOptions,
} from "@vaporcss/core";

export interface LightningCssTransformInput {
  filename: string;
  code: Buffer;
  minify: boolean;
  targets?: Record<string, number>;
}

export interface LightningCssTransformResult {
  code: Buffer;
}

export type LightningCssTransform = (
  input: LightningCssTransformInput
) => LightningCssTransformResult;

function loadLightningCssTransform(): LightningCssTransform {
  const require = createRequire(import.meta.url);
  try {
    const mod = require("lightningcss") as {
      transform: LightningCssTransform;
    };
    return mod.transform;
  } catch (error) {
    throw new Error(
      'LightningCssProcessor: "lightningcss" is not installed. Install "lightningcss" to enable Lightning CSS post-processing.',
      { cause: error }
    );
  }
}

export class LightningCssProcessor implements CssPostProcessor {
  private readonly minify: boolean;
  private readonly targets?: Record<string, number>;
  private readonly transformFn?: LightningCssTransform;

  constructor(
    options: LightningCssOptions = {},
    transformFn?: LightningCssTransform
  ) {
    this.minify = options.minify ?? true;
    this.targets = options.targets;
    this.transformFn = transformFn;
  }

  process(css: string, filename = "vapor.css"): string {
    if (!css) {
      return "";
    }

    const transform = this.transformFn ?? loadLightningCssTransform();
    const result = transform({
      filename,
      code: Buffer.from(css),
      minify: this.minify,
      targets: this.targets,
    });

    return result.code.toString("utf8");
  }
}

export function createCssPostProcessor(
  options: VaporPluginOptions = {}
): CssPostProcessor | undefined {
  const resolved = VaporOptions.create(options);
  if (!resolved.lightningcss || resolved.env !== "production") {
    return undefined;
  }

  const lightningOptions =
    typeof resolved.lightningcss === "object" ? resolved.lightningcss : {};

  return new LightningCssProcessor({
    minify: lightningOptions.minify ?? true,
    targets: lightningOptions.targets,
  });
}
