import type { StylePrimitiveValue } from "../compilation/style-compiler";
import { StyleRule } from "../rules/style-rule";
import { hash } from "../shared/hash";
import { isPlainObject } from "../shared/object";
import { kebabize } from "../shared/string";

export interface KeyframesCompilerOptions {
  classPrefix?: string;
}

export type KeyframeDeclarations = Record<string, StylePrimitiveValue | undefined>;

export type KeyframesInput = Record<string, KeyframeDeclarations | undefined>;

export interface CompiledKeyframes {
  animationName: string;
  rules: StyleRule[];
}

function formatDeclaration(
  step: string,
  property: string,
  value: StylePrimitiveValue
): string {
  if (!property.trim()) {
    throw new Error("KeyframesCompiler: property name must not be empty");
  }

  if (isPlainObject(value)) {
    throw new Error(
      `KeyframesCompiler: nested object for "${property}" inside keyframe "${step}" is not supported`
    );
  }

  const cssProperty = kebabize(property);

  if (Array.isArray(value)) {
    if (value.length === 0) {
      throw new Error(
        `KeyframesCompiler: fallback array for "${property}" must not be empty`
      );
    }
    return [...value]
      .reverse()
      .map((item) => `${cssProperty}:${item};`)
      .join("");
  }

  return `${cssProperty}:${String(value)};`;
}

function formatFrameDeclarations(
  step: string,
  declarations: KeyframeDeclarations
): string {
  const entries: string[] = [];

  for (const property of Object.keys(declarations)) {
    const value = declarations[property];
    if (value === undefined) continue;

    entries.push(formatDeclaration(step, property, value));
  }

  return entries.join("");
}

export class KeyframesCompiler {
  private readonly classPrefix: string;

  constructor(options: KeyframesCompilerOptions = {}) {
    this.classPrefix = options.classPrefix ?? "vpr-";
  }

  compile(input: KeyframesInput): CompiledKeyframes {
    const framesCss: string[] = [];

    for (const step of Object.keys(input)) {
      const declarations = input[step];
      if (declarations === undefined) continue;

      if (!isPlainObject(declarations)) {
        throw new Error(
          `KeyframesCompiler: keyframe "${step}" must be an object of style declarations`
        );
      }

      const trimmedStep = step.trim();
      if (!trimmedStep) {
        throw new Error("KeyframesCompiler: keyframe step name must not be empty");
      }

      const declarationsCss = formatFrameDeclarations(
        trimmedStep,
        declarations as KeyframeDeclarations
      );
      if (!declarationsCss) continue;

      framesCss.push(`${trimmedStep}{${declarationsCss}}`);
    }

    if (framesCss.length === 0) {
      return { animationName: "", rules: [] };
    }

    const body = framesCss.join("");
    const animationName = `${this.classPrefix}k-${hash("keyframes", body)}`;
    const css = `@keyframes ${animationName}{${body}}`;

    return {
      animationName,
      rules: [StyleRule.fromTuple([animationName, css])],
    };
  }
}
