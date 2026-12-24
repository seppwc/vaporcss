import type {
  StyleDeclarations,
  StylePrimitiveValue,
} from "../compilation/style-compiler";
import { CssSelector } from "../rules/css-selector";
import { StyleRule } from "../rules/style-rule";
import { hash } from "../shared/hash";
import { isPlainObject } from "../shared/object";
import { kebabize } from "../shared/string";
import {
  resolveAtRuleAlias,
  type AtRuleAliasesMap,
} from "../theme/at-rule-aliases";

export type GlobalStyleEntry = StyleDeclarations | StyleDeclarations[];

export type GlobalStylesInput = Record<string, GlobalStyleEntry>;

export interface GlobalStyleCompilerOptions {
  classPrefix?: string;
  atRuleAliases?: AtRuleAliasesMap;
}

export interface CompiledGlobalStylesResult {
  rules: StyleRule[];
}

interface GlobalDeclarationGroup {
  selector: CssSelector;
  atRules: string[];
  declarations: Array<[property: string, value: StylePrimitiveValue]>;
}

function toCssProperty(property: string): string {
  return property.startsWith("--") ? property : kebabize(property);
}

function formatDeclarationEntries(
  declarations: ReadonlyArray<
    readonly [property: string, value: StylePrimitiveValue]
  >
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

export class GlobalStyleCompiler {
  private readonly classPrefix: string;
  private readonly atRuleAliases: AtRuleAliasesMap;

  constructor(options: GlobalStyleCompilerOptions = {}) {
    this.classPrefix = options.classPrefix ?? "vpr-";
    this.atRuleAliases = options.atRuleAliases ?? {};
  }

  compile(input: GlobalStylesInput): CompiledGlobalStylesResult {
    const groups: GlobalDeclarationGroup[] = [];
    const groupsByKey = new Map<string, GlobalDeclarationGroup>();

    for (const key of Object.keys(input)) {
      const entry = input[key];
      if (entry === undefined) continue;

      if (Array.isArray(entry)) {
        this.compileAtRuleArray(key, entry, [], groups);
        continue;
      }

      if (!isPlainObject(entry)) {
        throw new Error(
          `GlobalStyleCompiler: top-level entry "${key}" must be a style object`
        );
      }

      const resolvedAtRule = resolveAtRuleAlias(key, this.atRuleAliases);
      if (resolvedAtRule) {
        this.collectAtRuleNode(entry, [resolvedAtRule], groups, groupsByKey);
        continue;
      }

      if (key.startsWith("@")) {
        this.collectAtRuleNode(entry, [key], groups, groupsByKey);
        continue;
      }

      this.collectSelectorNode(
        entry,
        CssSelector.fromRaw(key),
        [],
        groups,
        groupsByKey
      );
    }

    const rules = groups
      .filter((group) => group.declarations.length > 0)
      .map((group) => this.buildRule(group));

    return { rules };
  }

  private compileAtRuleArray(
    key: string,
    entries: StyleDeclarations[],
    parentAtRules: string[],
    groups: GlobalDeclarationGroup[]
  ): void {
    const resolvedAtRule = resolveAtRuleAlias(key, this.atRuleAliases);
    if (!resolvedAtRule && !key.startsWith("@")) {
      throw new Error(
        `GlobalStyleCompiler: array value is only supported for at-rules, got "${key}"`
      );
    }

    const atRules = [...parentAtRules, resolvedAtRule ?? key];
    for (const item of entries) {
      if (!isPlainObject(item)) continue;
      const itemGroupsByKey = new Map<string, GlobalDeclarationGroup>();
      this.collectAtRuleNode(item, atRules, groups, itemGroupsByKey);
    }
  }

  private collectAtRuleNode(
    node: Record<string, unknown>,
    atRules: string[],
    groups: GlobalDeclarationGroup[],
    groupsByKey: Map<string, GlobalDeclarationGroup>
  ): void {
    const groupKey = `${atRules.join("|")}::`;

    for (const property of Object.keys(node)) {
      const value = node[property];
      if (value === undefined) continue;

      if (Array.isArray(value) && value.every((item) => isPlainObject(item))) {
        this.compileAtRuleArray(
          property,
          value as StyleDeclarations[],
          atRules,
          groups
        );
        continue;
      }

      if (!isPlainObject(value)) {
        const group = this.getOrCreateGroup(
          groupKey,
          CssSelector.root(),
          atRules,
          groups,
          groupsByKey
        );
        group.declarations.push([
          toCssProperty(property),
          value as StylePrimitiveValue,
        ]);
        continue;
      }

      const resolvedAtRule = resolveAtRuleAlias(property, this.atRuleAliases);
      if (resolvedAtRule) {
        this.collectAtRuleNode(
          value as Record<string, unknown>,
          [...atRules, resolvedAtRule],
          groups,
          groupsByKey
        );
        continue;
      }

      if (property.startsWith("@")) {
        this.collectAtRuleNode(
          value as Record<string, unknown>,
          [...atRules, property],
          groups,
          groupsByKey
        );
        continue;
      }

      this.collectSelectorNode(
        value as StyleDeclarations,
        CssSelector.fromRaw(property),
        atRules,
        groups,
        groupsByKey
      );
    }
  }

  private collectSelectorNode(
    declarations: StyleDeclarations,
    selector: CssSelector,
    atRules: string[],
    groups: GlobalDeclarationGroup[],
    groupsByKey: Map<string, GlobalDeclarationGroup>
  ): void {
    const groupKey = `${atRules.join("|")}::${selector.value}`;

    for (const property of Object.keys(declarations)) {
      const value = declarations[property];
      if (value === undefined) continue;

      if (!isPlainObject(value)) {
        const group = this.getOrCreateGroup(
          groupKey,
          selector,
          atRules,
          groups,
          groupsByKey
        );
        group.declarations.push([
          toCssProperty(property),
          value as StylePrimitiveValue,
        ]);
        continue;
      }

      const resolvedAtRule = resolveAtRuleAlias(property, this.atRuleAliases);
      if (resolvedAtRule) {
        this.collectSelectorNode(
          value as StyleDeclarations,
          selector,
          [...atRules, resolvedAtRule],
          groups,
          groupsByKey
        );
        continue;
      }

      if (property.startsWith("@")) {
        this.collectSelectorNode(
          value as StyleDeclarations,
          selector,
          [...atRules, property],
          groups,
          groupsByKey
        );
        continue;
      }

      this.collectSelectorNode(
        value as StyleDeclarations,
        selector.nest(property),
        atRules,
        groups,
        groupsByKey
      );
    }
  }

  private getOrCreateGroup(
    groupKey: string,
    selector: CssSelector,
    atRules: string[],
    groups: GlobalDeclarationGroup[],
    groupsByKey: Map<string, GlobalDeclarationGroup>
  ): GlobalDeclarationGroup {
    let group = groupsByKey.get(groupKey);
    if (!group) {
      group = { selector, atRules: [...atRules], declarations: [] };
      groupsByKey.set(groupKey, group);
      groups.push(group);
    }
    return group;
  }

  private buildRule(group: GlobalDeclarationGroup): StyleRule {
    const body = formatDeclarationEntries(group.declarations);
    const baseCss = group.selector.value
      ? `${group.selector.value}{${body}}`
      : body;
    const isFontFace = group.atRules[group.atRules.length - 1] === "@font-face";
    const hasLayer = group.atRules.some((rule) => rule.startsWith("@layer"));
    const atRules =
      hasLayer || isFontFace
        ? group.atRules
        : ["@layer global", ...group.atRules];
    const css = wrapWithAtRules(baseCss, atRules);
    const ruleHash = `${this.classPrefix}global-${hash("global", css)}`;

    return StyleRule.fromTuple([ruleHash, css]);
  }
}
