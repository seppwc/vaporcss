import type { NodePath } from "@babel/core";
import * as t from "@babel/types";
import type { StateManager } from "../lib/state";

export function handleImports(
  path: NodePath<t.ImportDeclaration>,
  state: StateManager
): void {
  if (path.node.source.value !== "vaporcss") {
    path.skip();
    return;
  }

  for (const importSpecifier of path.get("specifiers")) {
    if (importSpecifier.isImportSpecifier()) {
      const importedNode = importSpecifier.get("imported").node as t.Identifier;
      state.imports.registerImport(
        importedNode.name,
        importSpecifier.node.local?.name ?? importedNode.name
      );
    }

    if (importSpecifier.isImportNamespaceSpecifier()) {
      const scopeName = importSpecifier.get("local").node.name;
      state.imports.registerNamespace(scopeName);

      const binding = path.scope.getBinding(scopeName);
      if (!binding) return;

      for (const ref of binding.referencePaths) {
        const container = ref.container;
        if (
          !container ||
          !t.isNode(container) ||
          !t.isMemberExpression(container)
        ) {
          return;
        }
        const prop = container.property;
        if (!t.isIdentifier(prop)) return;
        state.imports.registerImport(prop.name);
      }
    }
  }

  path.remove();
}
