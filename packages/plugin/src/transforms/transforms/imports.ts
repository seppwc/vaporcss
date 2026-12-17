import type { NodePath } from "@babel/core";
import * as t from "@babel/types";
import type { StateManager } from "../../../lib/state";

function registerNamespaceImports(
  path: NodePath<t.ImportDeclaration>,
  scopeName: string,
  state: StateManager
): void {
  state.imports.registerNamespace(scopeName);

  const binding = path.scope.getBinding(scopeName);
  if (!binding) return;

  for (const ref of binding.referencePaths) {
    const container = ref.container;
    if (!container || !t.isNode(container) || !t.isMemberExpression(container)) {
      continue;
    }
    if (t.isIdentifier(container.property)) {
      state.imports.registerImport(container.property.name);
    }
  }
}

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
      continue;
    }

    if (importSpecifier.isImportNamespaceSpecifier()) {
      const scopeName = importSpecifier.get("local").node.name;
      registerNamespaceImports(path, scopeName, state);
    }
  }

  path.remove();
}
