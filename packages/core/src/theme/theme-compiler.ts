import type {
  StyleDeclarations,
  StylePrimitiveValue,
} from "../compilation/style-compiler";
import {
  KeyframesCompiler,
  type KeyframesInput,
} from "../keyframes/keyframes-compiler";
import { CssSelector } from "../rules/css-selector";
import { StyleRule } from "../rules/style-rule";
import { hash } from "../shared/hash";
import { isPlainObject } from "../shared/object";
import { kebabize } from "../shared/string";
import { CssVariable } from "../variables/css-variable";
import {
  buildAtRuleAliases,
  resolveAtRuleAlias,
  type AtRuleAliasesMap,
} from "./at-rule-aliases";

export type ThemeTokenValue = string | number;

export interface ThemeVariablesInput {
  [key: string]: ThemeTokenValue | ThemeVariablesInput;
}

export interface ThemeInput {
  variables?: ThemeVariablesInput;
  breakpoints?: Record<string, string>;
  containers?: Record<string, string>;
  composition?: Record<string, StyleDeclarations>;
  block?: Record<string, StyleDeclarations>;
  keyframes?: Record<string, KeyframesInput>;
}

export interface ThemeCompilerOptions {
  classPrefix?: string;
  varPrefix?: string;
  includeClassNames?: boolean;
  scopeKey?: string;
  atRuleAliases?: AtRuleAliasesMap;
}

export interface CompiledThemeResult {
  themeObject: Record<string, unknown>;
  rules: StyleRule[];
  atRuleAliases: Record<string, string>;
}

interface DeclarationGroup {
  selector: CssSelector;
  atRules: string[];
  declarations: Array<[property: string, value: StylePrimitiveValue]>;
}

const RESERVED_THEME_KEYS = new Set([
  "variables",
  "breakpoints",
  "containers",
  "composition",
  "block",
  "keyframes",
]);

function formatDeclarationEntries(
  declarations: ReadonlyArray<readonly [property: string, value: StylePrimitiveValue]>
): string {
  return declarations
    .map(([property, value]) => {
      if (Array.isArray(value)) {
        return [...value]
          .reverse()
          .map((item) => `${property}:${item};`)
          .join("");
      }
      return `${property}:${String(value)};`;
    })
    .join("");
}

function wrapWithAtRules(css: string, atRules: readonly string[]): string {
  let wrapped = css;
  for (let i = atRules.length - 1; i >= 0; i--) {
    wrapped = `${atRules[i]}{${wrapped}}`;
  }
  return wrapped;
}

function collectDeclarationGroups(
  declarations: StyleDeclarations,
  selector: CssSelector,
  atRules: string[],
  groupsByKey: Map<string, DeclarationGroup>,
  atRuleAliases: AtRuleAliasesMap
): void {
  const key = `${atRules.join("|")}::${selector.value}`;

  for (const property of Object.keys(declarations)) {
    const value = declarations[property];
    if (value === undefined) continue;

    if (!isPlainObject(value)) {
      let group = groupsByKey.get(key);
      if (!group) {
        group = { selector, atRules: [...atRules], declarations: [] };
        groupsByKey.set(key, group);
      }
      group.declarations.push([
        kebabize(property),
        value as StylePrimitiveValue,
      ]);
      continue;
    }

    const resolvedAtRule = resolveAtRuleAlias(property, atRuleAliases);
    if (resolvedAtRule) {
      collectDeclarationGroups(
        value as StyleDeclarations,
        selector,
        [...atRules, resolvedAtRule],
        groupsByKey,
        atRuleAliases
      );
      continue;
    }

    if (property.startsWith("@")) {
      collectDeclarationGroups(
        value as StyleDeclarations,
        selector,
        [...atRules, property],
        groupsByKey,
        atRuleAliases
      );
      continue;
    }

    collectDeclarationGroups(
      value as StyleDeclarations,
      selector.nest(property),
      atRules,
      groupsByKey,
      atRuleAliases
    );
  }
}

export class ThemeCompiler {
  private readonly classPrefix: string;
  private readonly varPrefix: string;
  private readonly includeClassNames: boolean;
  private readonly scopeKey: string;
  private readonly inheritedAtRuleAliases: AtRuleAliasesMap;

  constructor(options: ThemeCompilerOptions = {}) {
    this.classPrefix = options.classPrefix ?? "vpr-";
    this.varPrefix = options.varPrefix ?? "vth-";
    this.includeClassNames = options.includeClassNames ?? true;
    this.scopeKey = options.scopeKey ?? "";
    this.inheritedAtRuleAliases = options.atRuleAliases ?? {};
  }

  compile(input: ThemeInput): CompiledThemeResult {
    const rules: StyleRule[] = [];

    const { breakpoints, containers, aliases } = buildAtRuleAliases(
      input.breakpoints,
      input.containers
    );
    const mergedAliases: Record<string, string> = {
      ...this.inheritedAtRuleAliases,
      ...aliases,
    };

    const { tokenRefs, variableNames, variableDeclarations } =
      this.compileVariables(input.variables ?? {});

    if (variableDeclarations.length > 0) {
      const body = variableDeclarations.join("");
      const ruleHash = `${this.classPrefix}theme-${hash("theme", body)}`;
      const css = `@layer theme{:where(:root){${body}}}`;
      rules.push(StyleRule.fromTuple([ruleHash, css]));
    }

    const composition = this.compileScopedLayer(
      "composition",
      input.composition ?? {},
      rules,
      mergedAliases
    );
    const block = this.compileScopedLayer(
      "block",
      input.block ?? {},
      rules,
      mergedAliases
    );
    const keyframes = this.compileKeyframes(input.keyframes ?? {}, rules);

    const themeObject: Record<string, unknown> = {
      ...tokenRefs,
      variables: variableNames,
      breakpoints,
      containers,
      composition,
      block,
      keyframes,
    };

    return { themeObject, rules, atRuleAliases: aliases };
  }

  private compileKeyframes(
    entries: Record<string, KeyframesInput>,
    rules: StyleRule[]
  ): Record<string, string> {
    const keyframesMap: Record<string, string> = {};
    const keyframesCompiler = new KeyframesCompiler({
      classPrefix: this.classPrefix,
    });

    for (const entryName of Object.keys(entries)) {
      const entry = entries[entryName];
      if (!entry) continue;

      const { animationName, rules: keyframeRules } =
        keyframesCompiler.compile(entry);
      keyframesMap[entryName] = animationName;
      rules.push(...keyframeRules);
    }

    return keyframesMap;
  }

  private compileVariables(variablesInput: ThemeVariablesInput): {
    tokenRefs: Record<string, unknown>;
    variableNames: Record<string, unknown>;
    variableDeclarations: string[];
  } {
    for (const key of Object.keys(variablesInput)) {
      if (RESERVED_THEME_KEYS.has(key)) {
        throw new Error(
          `ThemeCompiler: top-level variable group "${key}" conflicts with reserved theme property`
        );
      }
    }

    const tokenRefs: Record<string, unknown> = {};
    const variableNames: Record<string, unknown> = {};
    const variableDeclarations: string[] = [];

    this.walkVariables(
      variablesInput,
      [],
      tokenRefs,
      variableNames,
      variableDeclarations
    );

    return { tokenRefs, variableNames, variableDeclarations };
  }

  private walkVariables(
    node: ThemeVariablesInput,
    path: string[],
    tokenRefsTarget: Record<string, unknown>,
    variableNamesTarget: Record<string, unknown>,
    variableDeclarations: string[]
  ): void {
    for (const key of Object.keys(node)) {
      const value = node[key];
      if (value === undefined) continue;

      const currentPath = [...path, key];

      if (isPlainObject(value)) {
        const nestedRefs: Record<string, unknown> = {};
        const nestedNames: Record<string, unknown> = {};
        tokenRefsTarget[key] = nestedRefs;
        variableNamesTarget[key] = nestedNames;

        this.walkVariables(
          value as ThemeVariablesInput,
          currentPath,
          nestedRefs,
          nestedNames,
          variableDeclarations
        );
        continue;
      }

      const cssVar = CssVariable.create({
        name: currentPath.join("-"),
        scopeKey: this.scopeKey,
        fallbacks: [value],
        varPrefix: this.varPrefix,
      });

      const propertyName = cssVar.toPropertyName();
      tokenRefsTarget[key] = `var(${propertyName})`;
      variableNamesTarget[key] = propertyName;
      variableDeclarations.push(`${propertyName}:${String(value)};`);
    }
  }

  private compileScopedLayer(
    layerName: "composition" | "block",
    entries: Record<string, StyleDeclarations>,
    rules: StyleRule[],
    atRuleAliases: AtRuleAliasesMap
  ): Record<string, string> {
    const classMap: Record<string, string> = {};

    for (const entryName of Object.keys(entries)) {
      const declarations = entries[entryName];
      if (!declarations) continue;

      const groupsByKey = new Map<string, DeclarationGroup>();
      collectDeclarationGroups(
        declarations,
        CssSelector.root(),
        [],
        groupsByKey,
        atRuleAliases
      );

      const groups = Array.from(groupsByKey.values());
      if (groups.length === 0) {
        classMap[entryName] = this.includeClassNames ? entryName : "";
        continue;
      }

      const serialized = groups
        .map(
          (group) =>
            `${group.atRules.join("")}${group.selector.value}{${formatDeclarationEntries(group.declarations)}}`
        )
        .join("");

      const scopedClass = `${this.classPrefix}${hash(
        `${layerName}:${entryName}`,
        serialized
      )}`;

      for (const group of groups) {
        const ruleSelector = group.selector.formatForClass(scopedClass);
        const body = formatDeclarationEntries(group.declarations);
        const baseCss = `${ruleSelector}{${body}}`;
        const wrappedCss = wrapWithAtRules(baseCss, [
          `@layer ${layerName}`,
          ...group.atRules,
        ]);

        const isBaseGroup =
          group.selector.value === "" && group.atRules.length === 0;
        const ruleHash = isBaseGroup
          ? scopedClass
          : `${scopedClass}-${hash(group.selector.value, group.atRules.join(""))}`;

        rules.push(StyleRule.fromTuple([ruleHash, wrappedCss]));
      }

      classMap[entryName] = this.includeClassNames
        ? `${entryName} ${scopedClass}`
        : scopedClass;
    }

    return classMap;
  }
}
