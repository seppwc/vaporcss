import { CssSelector } from "../rules/css-selector";
import { StyleRule } from "../rules/style-rule";
import { isPlainObject } from "../shared/object";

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

    for (const className of Object.keys(styleObject)) {
      const classNames: string[] = this.includeClassNames ? [className] : [];
      const generated = this.compileDeclarations(styleObject[className] ?? {});

      for (const rule of generated) {
        if (!seenHashes.has(rule.hash)) {
          seenHashes.add(rule.hash);
          rules.push(rule);
        }
        classNames.push(rule.hash);
      }

      classMap[className] = classNames.join(" ");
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

      if (!isPlainObject(value)) {
        rules.push(
          StyleRule.create({
            property,
            value,
            selector: selector.value,
            atRules,
            classPrefix: this.classPrefix,
          })
        );
        continue;
      }

      if (property.startsWith("@")) {
        rules.push(
          ...this.compileDeclarations(value, selector, [...atRules, property])
        );
        continue;
      }

      rules.push(
        ...this.compileDeclarations(value, selector.nest(property), atRules)
      );
    }

    return rules;
  }
}
