import type { NodePath } from "@babel/core";
import * as t from "@babel/types";
import { GlobalStyleCompiler } from "@vaporcss/core";
import type { StateManager } from "../../lib/state";
import { AstStyleEvaluator } from "./ast-evaluator";

export function parseDefineGlobalStyles(
  path: NodePath<t.CallExpression>,
  state: StateManager
): void {
  const arg = path.get("arguments")[0];
  if (!arg || !arg.isObjectExpression()) return;

  const options = state.getOptions();
  const compiler = new GlobalStyleCompiler({
    classPrefix: options.classPrefix,
    atRuleAliases: state.getAtRuleAliases(),
  });

  const evaluator = new AstStyleEvaluator({
    filename: state.sourceFilename,
    moduleResolver: state.moduleResolver,
    allowObjectArrays: true,
  });

  const plainObject = evaluator.evaluateGlobalObject(arg);
  const { rules } = compiler.compile(plainObject);

  for (const rule of rules) {
    state.addRule(rule);
  }

  if (path.parentPath.isExpressionStatement()) {
    path.parentPath.remove();
    return;
  }

  path.replaceWith(t.unaryExpression("void", t.numericLiteral(0)));
}
