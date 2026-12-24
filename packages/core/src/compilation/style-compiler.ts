import { CssSelector } from "../rules/css-selector";
import { StyleRule } from "../rules/style-rule";
import { isPlainObject } from "../shared/object";
import {
  resolveAtRuleAlias,
  type AtRuleAliasesMap,
} from "../theme/at-rule-aliases";

export type StylePrimitiveValue = string | number | Array<string | number>;

export type StyleDeclarationValue = StylePrimitiveValue | StyleDeclarations;

export interface StyleDeclarations {
  [property: string]: StyleDeclarationValue;
}

export interface StyleCompilerOptions {
  classPrefix?: string;
  includeClassNames?: boolean;
  atRuleAliases?: AtRuleAliasesMap;
}

export interface CompiledStyles {
  classMap: Record<string, string>;
  rules: StyleRule[];
}

export class StyleCompiler {
  private readonly classPrefix: string;
  private readonly includeClassNames: boolean;
  private readonly atRuleAliases: AtRuleAliasesMap;

  constructor(options: StyleCompilerOptions = {}) {
    this.classPrefix = options.classPrefix ?? "vpr-";
    this.includeClassNames = options.includeClassNames ?? true;
    this.atRuleAliases = options.atRuleAliases ?? {};
  }

  compile(styleObject: Record<string, StyleDeclarations>): CompiledStyles {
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
    declarations: StyleDeclarations,
    selector: CssSelector = CssSelector.root(),
    atRules: string[] = []
  ): StyleRule[] {
    const rules: StyleRule[] = [];

    for (const property of Object.keys(declarations)) {
      const value = declarations[property];
      if (value === undefined) continue;

      if (!isPlainObject(value)) {
        rules.push(
          StyleRule.create({
            property,
            value: value as StylePrimitiveValue,
            selector: selector.value,
            atRules,
            classPrefix: this.classPrefix,
          })
        );
        continue;
      }

      if (property.startsWith("@")) {
        const resolvedAtRule = resolveAtRuleAlias(property, this.atRuleAliases);
        rules.push(
          ...this.compileDeclarations(
            value as StyleDeclarations,
            selector,
            [...atRules, resolvedAtRule ?? property]
          )
        );
        continue;
      }

      const resolvedAtRule = resolveAtRuleAlias(property, this.atRuleAliases);
      if (resolvedAtRule) {
        rules.push(
          ...this.compileDeclarations(
            value as StyleDeclarations,
            selector,
            [...atRules, resolvedAtRule]
          )
        );
        continue;
      }

      rules.push(
        ...this.compileDeclarations(
          value as StyleDeclarations,
          selector.nest(property),
          atRules
        )
      );
    }

    return rules;
  }
}
