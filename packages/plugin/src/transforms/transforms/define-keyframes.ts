import type { NodePath } from "@babel/core";
import * as t from "@babel/types";
import { KeyframesCompiler, type KeyframesInput } from "@vaporcss/core";
import type { StateManager } from "../../../lib/state";
import { AstStyleEvaluator } from "./ast-evaluator";

export function parseDefineKeyframes(
  path: NodePath<t.CallExpression>,
  state: StateManager
): void {
  const arg = path.get("arguments")[0];
  if (!arg || !arg.isObjectExpression()) return;

  const options = state.getOptions();
  const compiler = new KeyframesCompiler({
    classPrefix: options.classPrefix,
  });

  const evaluator = new AstStyleEvaluator({
    filename: state.sourceFilename,
    moduleResolver: state.moduleResolver,
  });
  const plainObject = evaluator.evaluateObject(
    arg
  ) as unknown as KeyframesInput;
  const { animationName, rules } = compiler.compile(plainObject);

  for (const rule of rules) {
    state.addRule(rule);
  }

  path.replaceWith(t.stringLiteral(animationName));
}
