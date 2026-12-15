import { CssSelector } from "./css-selector";
import { isPlainObject } from "../primitives/hash";
import { StyleRule } from "./style-rule";

export interface StyleCompilerOptions {
  classPrefix?: string;
  includeClassNames?: boolean;
}

export interface CompiledStyles {
  classMap: Record<string, string>;
  rules: StyleRule[];
}

export class StyleCompiler {
  private readonly classPrefix: string;
  private readonly includeClassNames: boolean;

  constructor(options: StyleCompilerOptions = {}) {
    this.classPrefix = options.classPrefix ?? "vpr-";
    this.includeClassNames = options.includeClassNames ?? true;
  }

  compile(styleObject: Record<string, Record<string, any>>): CompiledStyles {
    const classMap: Record<string, string> = {};
    const rules: StyleRule[] = [];
    const seenHashes = new Set<string>();

    for (const clsName of Object.keys(styleObject)) {
      const classNames: string[] = this.includeClassNames ? [clsName] : [];
      const generated = this.compileDeclarations(styleObject[clsName] ?? {});

      for (const rule of generated) {
        if (!seenHashes.has(rule.hash)) {
          seenHashes.add(rule.hash);
          rules.push(rule);
        }
        classNames.push(rule.hash);
      }

      classMap[clsName] = classNames.join(" ");
    }

    return { classMap, rules };
  }

  compileDeclarations(
    declarations: Record<string, any>,
    selector: CssSelector = CssSelector.root(),
    atRules: string[] = []
  ): StyleRule[] {
    const rules: StyleRule[] = [];

    for (const property of Object.keys(declarations)) {
      const value = declarations[property];

      if (isPlainObject(value)) {
        if (property.startsWith("@")) {
          rules.push(
            ...this.compileDeclarations(value, selector, [...atRules, property])
          );
        } else {
          const nextSelector = selector.nest(property);
          rules.push(...this.compileDeclarations(value, nextSelector, atRules));
        }
        continue;
      }

      rules.push(
        StyleRule.create({
          property,
          value,
          selector: selector.value,
          atRules,
          classPrefix: this.classPrefix,
        })
      );
    }

    return rules;
  }
}
