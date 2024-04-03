import { NodePath } from "@babel/core";
import * as t from "@babel/types";
import { StateManager } from "../lib/state";
import { hash } from "../lib/utils";

export function parseDefineVars(
  path: NodePath<t.CallExpression>,
  state: StateManager
) {
  const parent = path.parent;

  if (!t.isVariableDeclarator(parent)) return;

  if (!parent.id.loc?.identifierName) return;

  const identifierName = parent.id.loc.identifierName;

  const binding = path.scope.getBinding(identifierName);

  const args = (path.node.arguments ?? []) as any[]

  const fallbackValues = args.map((a)=> (a as t.StringLiteral | t.NumericLiteral).value)

  const variableHashAsProperty = `--vcp-${hash(identifierName + state.filename, fallbackValues.join(""))}`
  const variableHashAsValue = `var(${variableHashAsProperty},${fallbackValues.join(", ")})`

  if (binding === undefined) return;

  for (const ref of binding.referencePaths) {
    const parent = ref.parent;

    if (t.isObjectProperty(parent)) {
        if (parent.computed) {
            parent.key = t.stringLiteral(variableHashAsProperty)
        } else {
            parent.value = t.stringLiteral(variableHashAsValue)
        }
    }

    if(!t.isObjectProperty(parent)) {
        ref.replaceWith(t.stringLiteral(variableHashAsProperty))
     }

  }

  path.parentPath.remove();
}
