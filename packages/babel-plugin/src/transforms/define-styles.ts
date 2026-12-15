import type { NodePath } from "@babel/core";
import * as t from "@babel/types";
import { StyleCompiler } from "@vaporcss/core";
import type { StateManager } from "../lib/state";
import { AstStyleEvaluator } from "./ast-evaluator";

const evaluator = new AstStyleEvaluator();
const compiler = new StyleCompiler();

export function parseDefineStyles(
  path: NodePath<t.CallExpression>,
  state: StateManager
): void {
  const arg = path.get("arguments")[0];
  if (!arg || !arg.isObjectExpression()) return;

  const plainObject = evaluator.evaluateObject(arg);
  const { classMap, rules } = compiler.compile(plainObject);

  for (const rule of rules) {
    state.addRule(rule);
  }

  const properties = Object.keys(classMap).map((key) =>
    t.objectProperty(t.identifier(key), t.stringLiteral(classMap[key]!))
  );

  path.replaceWith(t.objectExpression(properties));
}
