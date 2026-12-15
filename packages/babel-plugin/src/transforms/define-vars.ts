import { NodePath } from "@babel/core";
import * as t from "@babel/types";
import { StateManager } from "../lib/state";
import { hash } from "../lib/utils";

export function parseDefineVars(
  path: NodePath<t.CallExpression>,
  state: StateManager
) {
  const parent = path.parent;

  if (!t.isVariableDeclarator(parent) || !t.isIdentifier(parent.id)) return;

  const identifierName = parent.id.name;
  const binding = path.scope.getBinding(identifierName);
  const args = path.node.arguments ?? [];

  const fallbackValues = args
    .filter(
      (a): a is t.StringLiteral | t.NumericLiteral =>
        t.isStringLiteral(a) || t.isNumericLiteral(a)
    )
    .map((a) => a.value);

  const variableHashAsProperty = `--vcp-${hash(
    identifierName + (state.filename ?? ""),
    fallbackValues.join("")
  )}`;
  const variableHashAsValue = `var(${variableHashAsProperty},${fallbackValues.join(
    ", "
  )})`;

  if (binding === undefined) return;

  for (const ref of binding.referencePaths) {
    const refParent = ref.parent;

    if (t.isObjectProperty(refParent)) {
      if (refParent.computed) {
        refParent.key = t.stringLiteral(variableHashAsProperty);
        refParent.computed = false;
      } else {
        refParent.value = t.stringLiteral(variableHashAsValue);
      }
    } else {
      ref.replaceWith(t.stringLiteral(variableHashAsProperty));
    }
  }

  path.parentPath.remove();
}
