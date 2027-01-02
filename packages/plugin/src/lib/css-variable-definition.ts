import type { NodePath } from "@babel/core";
import * as t from "@babel/types";
import { CssVariable } from "@vaporcss/core";

export interface CssVariableScope {
  scopeKey?: string;
  varPrefix?: string;
}

function isFallback(value: unknown): value is string | number {
  return typeof value === "string" || typeof value === "number";
}

function extractFallbacks(
  callPath: NodePath<t.CallExpression>
): Array<string | number> {
  return callPath
    .get("arguments")
    .flatMap((argument): unknown => argument.evaluate().value)
    .filter(isFallback);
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
    fallbacks: extractFallbacks(callPath),
    varPrefix: scope.varPrefix,
  });
}
