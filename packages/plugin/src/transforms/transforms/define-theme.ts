import type { NodePath } from "@babel/core";
import * as t from "@babel/types";
import {
  isPlainObject,
  ThemeCompiler,
  type ThemeInput,
} from "@vaporcss/core";
import type { StateManager } from "../../lib/state";
import { AstStyleEvaluator } from "./ast-evaluator";

const VALID_IDENTIFIER = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/;

function toPropertyKey(key: string): t.Identifier | t.StringLiteral {
  return VALID_IDENTIFIER.test(key) ? t.identifier(key) : t.stringLiteral(key);
}

function toAstValue(value: unknown): t.Expression {
  if (isPlainObject(value)) {
    const properties = Object.keys(value).map((key) =>
      t.objectProperty(toPropertyKey(key), toAstValue(value[key]))
    );
    return t.objectExpression(properties);
  }

  return t.stringLiteral(String(value));
}

export function parseDefineTheme(
  path: NodePath<t.CallExpression>,
  state: StateManager
): void {
  const args = path.get("arguments");
  let themeInput: ThemeInput = {};

  if (args.length > 0) {
    const arg = args[0];
    if (!arg || !arg.isObjectExpression()) return;
    const evaluator = new AstStyleEvaluator({
      filename: state.sourceFilename,
      moduleResolver: state.moduleResolver,
    });
    themeInput = evaluator.evaluateObject(arg) as unknown as ThemeInput;
  }

  const options = state.getOptions();
  const compiler = new ThemeCompiler({
    classPrefix: options.classPrefix,
    varPrefix: options.themeVarPrefix,
    includeClassNames: options.includeClassNames,
    scopeKey: state.filename,
    atRuleAliases: state.getAtRuleAliases(),
  });

  const { themeObject, rules, atRuleAliases } = compiler.compile(themeInput);

  state.addAtRuleAliases(atRuleAliases);

  for (const rule of rules) {
    state.addRule(rule);
  }

  path.replaceWith(toAstValue(themeObject));
}
