import type { NodePath } from "@babel/core";
import * as t from "@babel/types";
import { CssVariable } from "@vaporcss/core";
import type { StateManager } from "../lib/state";

export function parseDefineVars(
  path: NodePath<t.CallExpression>,
  state: StateManager
): void {
  const parent = path.parent;
  if (!t.isVariableDeclarator(parent) || !t.isIdentifier(parent.id)) return;

  const identifierName = parent.id.name;
  const binding = path.scope.getBinding(identifierName);
  if (binding === undefined) return;

  const args = path.node.arguments ?? [];
  const fallbacks = args
    .filter(
      (arg): arg is t.StringLiteral | t.NumericLiteral =>
        t.isStringLiteral(arg) || t.isNumericLiteral(arg)
    )
    .map((arg) => arg.value);

  const options = state.getOptions();
  const cssVar = CssVariable.create({
    name: identifierName,
    scopeKey: state.filename,
    fallbacks,
    varPrefix: options.varPrefix,
  });

  for (const ref of binding.referencePaths) {
    const refParent = ref.parent;

    if (t.isObjectProperty(refParent)) {
      if (refParent.computed) {
        refParent.key = t.stringLiteral(cssVar.toPropertyName());
        refParent.computed = false;
      } else {
        refParent.value = t.stringLiteral(cssVar.toVarExpression());
      }
    } else {
      ref.replaceWith(t.stringLiteral(cssVar.toPropertyName()));
    }
  }

  path.parentPath.remove();
}
