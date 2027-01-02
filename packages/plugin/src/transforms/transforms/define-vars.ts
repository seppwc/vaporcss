import type { NodePath } from "@babel/core";
import * as t from "@babel/types";
import type { CssVariable } from "@vaporcss/core";
import { createCssVariable } from "../../lib/css-variable-definition";
import type { StateManager } from "../../lib/state";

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

type Binding = NonNullable<ReturnType<NodePath["scope"]["getBinding"]>>;

/** Exports and `typeof` types refer to the variable itself, not to its value. */
function isValueReference(ref: NodePath<t.Node>): boolean {
  return (
    ref.isIdentifier() &&
    !t.isExportSpecifier(ref.parent) &&
    !t.isTSTypeQuery(ref.parent)
  );
}

/** Returns whether nothing refers to the binding any more. */
function inlineVarReferences(binding: Binding, cssVar: CssVariable): boolean {
  const valueReferences = binding.referencePaths.filter(isValueReference);
  for (const ref of valueReferences) {
    replaceVarReference(ref, cssVar);
  }
  return valueReferences.length === binding.referencePaths.length;
}

export function parseDefineVars(
  path: NodePath<t.CallExpression>,
  state: StateManager
): void {
  const cssVar = createCssVariable(path, {
    scopeKey: state.filename,
    varPrefix: state.getOptions().varPrefix,
    evaluate: (expression) => state.evaluateExpression(expression),
  });
  if (!cssVar) return;

  const { id } = path.parent as t.VariableDeclarator;
  const binding = path.scope.getBinding((id as t.Identifier).name);
  if (binding === undefined) return;

  if (inlineVarReferences(binding, cssVar)) {
    path.parentPath.remove();
    return;
  }
  path.replaceWith(t.stringLiteral(cssVar.toPropertyName()));
}

function getImportedName(
  specifier: t.ImportDeclaration["specifiers"][number]
): string | undefined {
  if (t.isImportDefaultSpecifier(specifier)) return "default";
  if (!t.isImportSpecifier(specifier)) return undefined;

  const { imported } = specifier;
  return t.isIdentifier(imported) ? imported.name : imported.value;
}

/** Inlines variables that another file defines, as if this file defined them. */
export function inlineImportedVars(
  path: NodePath<t.ImportDeclaration>,
  state: StateManager
): void {
  if (!state.sourceFilename) return;

  for (const specifier of path.get("specifiers")) {
    const importedName = getImportedName(specifier.node);
    const binding = path.scope.getBinding(specifier.node.local.name);
    if (!importedName || !binding?.referenced) continue;

    const cssVar = state.moduleResolver.resolveExportedVariable(
      state.sourceFilename,
      path.node.source.value,
      importedName
    );
    if (cssVar && inlineVarReferences(binding, cssVar)) {
      specifier.remove();
    }
  }
}
