import { StateManager } from "../lib/state";
import * as t from "@babel/types";
import type { NodePath } from "@babel/core";

export function handleImports(
  path: NodePath<t.ImportDeclaration>,
  state: StateManager
) {
  if (path.node.source.value !== "vaporcss") return path.stop();
  const importSpecifiers = path.get("specifiers");

  for (const importSpecifier of importSpecifiers) {
    if (importSpecifier.isImportSpecifier()) {
      const importedNode = importSpecifier.get("imported").node as t.Identifier;

      if (importSpecifier.node.local) {
        state.reMapImportNames(
          importedNode.name,
          importSpecifier.node.local.name,
        );
      }

      state.setImport(importedNode.name);
    }

    if (importSpecifier.isImportNamespaceSpecifier()) {
      const scopeName = importSpecifier.get("local").node.name;
      const binding = path.scope.getBinding(scopeName);
      if (!binding) return;

      for (const ref of binding.referencePaths) {
        const container = ref.container;

        if (!container) return;

        if (!t.isNode(container)) return;

        if (!t.isMemberExpression(container)) return;

        const prop = container.property;

        if (!t.isIdentifier(prop)) return;

        state.setImport(prop.name);
      }
    }
  }

  path.remove();
}
