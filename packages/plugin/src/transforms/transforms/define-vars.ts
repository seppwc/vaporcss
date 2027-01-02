import type { NodePath } from "@babel/core";
import * as t from "@babel/types";
import { CssVariable } from "@vaporcss/core";
import type { StateManager } from "../../lib/state";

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

function replaceVarReference(ref: NodePath<t.Node>, cssVar: CssVariable): void {
  let expression = ref;
  while (
    expression.parentPath?.isTemplateLiteral() ||
    expression.parentPath?.isBinaryExpression({ operator: "+" })
  ) {
    expression = expression.parentPath;
  }

  const { parent } = expression;
  const isInsideString = expression !== ref;
  const isInProperty = t.isObjectProperty(parent);
  const isComputedKey =
    isInProperty && parent.computed && expression.key === "key";

  // A variable is set by its name, and read with var().
  const isRead = !isComputedKey && (isInsideString || isInProperty);
  ref.replaceWith(
    t.stringLiteral(
      isRead ? cssVar.toVarExpression() : cssVar.toPropertyName()
    )
  );
  if (isComputedKey && !isInsideString) {
    parent.computed = false;
  }
}

export function parseDefineVars(
  path: NodePath<t.CallExpression>,
  state: StateManager
): void {
  const parent = path.parent;
  if (!t.isVariableDeclarator(parent) || !t.isIdentifier(parent.id)) return;

  const identifierName = parent.id.name;
  const binding = path.scope.getBinding(identifierName);
  if (binding === undefined) return;

  const fallbacks = extractFallbacks(path.node.arguments ?? []);

  const options = state.getOptions();
  const cssVar = CssVariable.create({
    name: identifierName,
    scopeKey: state.filename,
    fallbacks,
    varPrefix: options.varPrefix,
  });

  for (const ref of binding.referencePaths) {
    replaceVarReference(ref, cssVar);
  }

  path.parentPath.remove();
}
