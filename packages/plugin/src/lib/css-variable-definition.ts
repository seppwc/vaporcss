import type { NodePath } from "@babel/core";
import * as t from "@babel/types";
import { CssVariable } from "@vaporcss/core";

export interface CssVariableScope {
  scopeKey?: string;
  varPrefix?: string;
}

function extractFallbacks(
  args: t.CallExpression["arguments"]
): Array<string | number> {
  return args
    .filter(
      (arg): arg is t.StringLiteral | t.NumericLiteral =>
        t.isStringLiteral(arg) || t.isNumericLiteral(arg)
    )
    .map((arg) => arg.value);
}

/** Creates the variable that `const name = defineVar(...)` defines. */
export function createCssVariable(
  callPath: NodePath<t.CallExpression>,
  scope: CssVariableScope
): CssVariable | undefined {
  const declarator = callPath.parent;
  if (!t.isVariableDeclarator(declarator) || !t.isIdentifier(declarator.id)) {
    return undefined;
  }

  return CssVariable.create({
    name: declarator.id.name,
    scopeKey: scope.scopeKey,
    fallbacks: extractFallbacks(callPath.node.arguments),
    varPrefix: scope.varPrefix,
  });
}
