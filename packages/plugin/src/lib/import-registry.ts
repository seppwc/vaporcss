import type { NodePath } from "@babel/core";
import * as t from "@babel/types";

export type VaporImportName =
  | "defineStyles"
  | "defineKeyframes"
  | "defineVar"
  | "defineTheme"
  | "defineGlobalStyles"
  | "defineVariant";

const VALID_IMPORTS = new Set<string>([
  "defineStyles",
  "defineKeyframes",
  "defineVar",
  "defineTheme",
  "defineGlobalStyles",
  "defineVariant",
]);

export class ImportRegistry {
  private readonly activeImports = new Set<VaporImportName>();
  private readonly localToImported = new Map<string, string>();
  private readonly namespaceBindings = new Set<string>();

  registerImport(importedName: string, localName?: string): void {
    if (localName) {
      this.localToImported.set(localName, importedName);
    }
    if (VALID_IMPORTS.has(importedName)) {
      this.activeImports.add(importedName as VaporImportName);
    }
  }

  registerNamespace(localName: string): void {
    this.namespaceBindings.add(localName);
  }

  hasImport(importedName: VaporImportName): boolean {
    return this.activeImports.has(importedName);
  }

  hasAnyImport(): boolean {
    return this.activeImports.size > 0;
  }

  isCallTo(path: NodePath<t.Node>, targetImport: VaporImportName): boolean {
    if (!path.isCallExpression()) return false;

    const callee = path.node.callee;

    if (t.isIdentifier(callee)) {
      return this.localToImported.get(callee.name) === targetImport;
    }

    if (
      t.isMemberExpression(callee) &&
      t.isIdentifier(callee.object) &&
      this.namespaceBindings.has(callee.object.name) &&
      t.isIdentifier(callee.property)
    ) {
      return callee.property.name === targetImport;
    }

    return false;
  }
}
