import {
  StyleCompiler,
  type StyleDeclarations,
} from "../compilation/style-compiler";
import type { StyleRule } from "../rules/style-rule";

export type VariantPrimitiveValue = string | number | boolean;

export type CompoundVariantConditionValue =
  | VariantPrimitiveValue
  | VariantPrimitiveValue[];

export interface CompoundVariantInput {
  variants: Record<string, CompoundVariantConditionValue | undefined>;
  style: StyleDeclarations;
}

export interface VariantInput {
  base?: StyleDeclarations;
  variants?: Record<string, Record<string, StyleDeclarations>>;
  compoundVariants?: CompoundVariantInput[];
  defaultVariants?: Record<string, VariantPrimitiveValue | undefined>;
}

export interface VariantCompilerOptions {
  classPrefix?: string;
}

export interface CompiledCompoundVariant {
  variants: Record<string, string | string[]>;
  className: string;
}

export interface CompiledVariantResult {
  base: string;
  variants: Record<string, Record<string, string>>;
  compoundVariants: CompiledCompoundVariant[];
  defaultVariants: Record<string, string>;
  rules: StyleRule[];
}

function normalizeConditionValue(
  value: CompoundVariantConditionValue
): string | string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item));
  }
  return String(value);
}

export class VariantCompiler {
  private readonly styleCompiler: StyleCompiler;

  constructor(options: VariantCompilerOptions = {}) {
    this.styleCompiler = new StyleCompiler({
      classPrefix: options.classPrefix,
      includeClassNames: false,
    });
  }

  compile(input: VariantInput): CompiledVariantResult {
    const rules: StyleRule[] = [];
    const seenHashes = new Set<string>();

    const compileBlock = (declarations?: StyleDeclarations): string => {
      if (!declarations) return "";

      const generated = this.styleCompiler.compileDeclarations(declarations);
      const classNames: string[] = [];

      for (const rule of generated) {
        if (!seenHashes.has(rule.hash)) {
          seenHashes.add(rule.hash);
          rules.push(rule);
        }
        classNames.push(rule.hash);
      }

      return classNames.join(" ");
    };

    const base = compileBlock(input.base);
    const variants = this.compileVariants(input.variants ?? {}, compileBlock);
    const compoundVariants = this.compileCompoundVariants(
      input.compoundVariants ?? [],
      compileBlock
    );
    const defaultVariants = this.normalizeDefaults(input.defaultVariants ?? {});

    return {
      base,
      variants,
      compoundVariants,
      defaultVariants,
      rules,
    };
  }

  private compileVariants(
    variantGroups: Record<string, Record<string, StyleDeclarations>>,
    compileBlock: (declarations?: StyleDeclarations) => string
  ): Record<string, Record<string, string>> {
    const compiled: Record<string, Record<string, string>> = {};

    for (const groupName of Object.keys(variantGroups)) {
      const group = variantGroups[groupName];
      if (!group) continue;

      const compiledGroup: Record<string, string> = {};
      for (const optionName of Object.keys(group)) {
        compiledGroup[optionName] = compileBlock(group[optionName]);
      }
      compiled[groupName] = compiledGroup;
    }

    return compiled;
  }

  private compileCompoundVariants(
    entries: CompoundVariantInput[],
    compileBlock: (declarations?: StyleDeclarations) => string
  ): CompiledCompoundVariant[] {
    const compiled: CompiledCompoundVariant[] = [];

    for (const entry of entries) {
      const normalizedVariants: Record<string, string | string[]> = {};
      for (const key of Object.keys(entry.variants)) {
        const value = entry.variants[key];
        if (value === undefined) continue;
        normalizedVariants[key] = normalizeConditionValue(value);
      }

      compiled.push({
        variants: normalizedVariants,
        className: compileBlock(entry.style),
      });
    }

    return compiled;
  }

  private normalizeDefaults(
    defaults: Record<string, VariantPrimitiveValue | undefined>
  ): Record<string, string> {
    const normalized: Record<string, string> = {};

    for (const key of Object.keys(defaults)) {
      const value = defaults[key];
      if (value === undefined) continue;
      normalized[key] = String(value);
    }

    return normalized;
  }
}
