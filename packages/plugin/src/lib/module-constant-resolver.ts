import fs from "node:fs";
import path from "node:path";
import { parseSync, traverse, type NodePath } from "@babel/core";
import * as t from "@babel/types";
import { isPlainObject, type CssVariable, type ThemeInput } from "@vaporcss/core";
import { createCssVariable } from "./css-variable-definition";
import { ImportRegistry, type VaporImportName } from "./import-registry";
import { getSyntaxPlugin } from "./syntax-plugin";

export interface ModuleFileSystem {
  exists(filePath: string): boolean;
  readFile(filePath: string): string;
}

export class NodeModuleFileSystem implements ModuleFileSystem {
  exists(filePath: string): boolean {
    try {
      return fs.statSync(filePath).isFile();
    } catch {
      return false;
    }
  }

  readFile(filePath: string): string {
    return fs.readFileSync(filePath, "utf8");
  }
}

export type ResolvedExportTarget =
  | { kind: "ast"; nodePath: NodePath<t.Node>; filePath: string }
  | { kind: "json"; value: unknown }
  | { kind: "namespace"; targets: Map<string, ResolvedExportTarget> };

interface ReExportTarget {
  source: string;
  importedName: string;
}

export interface ResolvedThemeDefinition {
  filePath: string;
  argPath: NodePath<t.ObjectExpression>;
}

export interface ModuleDefinitionOptions {
  varPrefix?: string;
  evaluate?: (filePath: string, expression: NodePath<t.Node>) => unknown;
  resolveScopeKey?: (filePath: string) => string | undefined;
  /** Compiles the theme that the given file defines to its token references. */
  compileTheme?: (
    filePath: string,
    themeInput: ThemeInput
  ) => Record<string, unknown>;
}

interface ParsedModule {
  vaporImports: ImportRegistry;
  exports: Map<string, NodePath<t.Node>>;
  reExports: Map<string, ReExportTarget>;
  namespaceReExports: Map<string, string>;
  wildcardReExports: string[];
  themeCalls: Array<NodePath<t.ObjectExpression>>;
  jsonValue?: unknown;
}

const RESOLVABLE_EXTENSIONS = [
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
] as const;

const JS_TO_TS_EXTENSION_MAP: Record<string, readonly string[]> = {
  ".js": [".ts", ".tsx"],
  ".jsx": [".tsx", ".ts"],
  ".mjs": [".mts", ".ts"],
  ".cjs": [".cts", ".ts"],
};

function isRelativeSpecifier(specifier: string): boolean {
  return (
    specifier.startsWith("./") ||
    specifier.startsWith("../") ||
    specifier === "." ||
    specifier === ".."
  );
}

function getExportedName(node: t.Identifier | t.StringLiteral): string {
  return t.isIdentifier(node) ? node.name : node.value;
}

export class ModuleConstantResolver {
  private readonly parsedModules = new Map<string, ParsedModule | null>();
  private readonly resolvingKeys = new Set<string>();
  private readonly variableNamesByExpression = new Map<string, string>();

  constructor(
    private readonly fileSystem: ModuleFileSystem = new NodeModuleFileSystem(),
    private readonly definitionOptions: ModuleDefinitionOptions = {}
  ) {}

  isCallTo(
    filePath: string,
    callPath: NodePath<t.CallExpression>,
    importName: VaporImportName
  ): boolean {
    const vaporImports = this.getParsedModule(filePath)?.vaporImports;
    return vaporImports?.isCallTo(callPath, importName) ?? false;
  }

  compileTheme(
    filePath: string,
    themeInput: ThemeInput
  ): Record<string, unknown> | undefined {
    return this.definitionOptions.compileTheme?.(filePath, themeInput);
  }

  /** Resolves a `defineVar(...)` call in the given file to the variable it defines. */
  resolveVariable(
    filePath: string,
    callPath: NodePath<t.CallExpression>
  ): CssVariable | undefined {
    if (!this.isCallTo(filePath, callPath, "defineVar")) return undefined;

    const variable = createCssVariable(callPath, {
      scopeKey: this.definitionOptions.resolveScopeKey?.(filePath),
      varPrefix: this.definitionOptions.varPrefix,
      evaluate: (expression) =>
        this.definitionOptions.evaluate?.(filePath, expression),
    });
    if (variable) {
      this.variableNamesByExpression.set(
        variable.toVarExpression(),
        variable.toPropertyName()
      );
    }
    return variable;
  }

  resolveExportedVariable(
    fromFile: string,
    specifier: string,
    exportName: string
  ): CssVariable | undefined {
    const target = this.resolveExportTarget(fromFile, specifier, exportName);
    if (target?.kind !== "ast") return undefined;

    const definition = this.followLocalConstant(target.nodePath);
    return definition.isCallExpression()
      ? this.resolveVariable(target.filePath, definition)
      : undefined;
  }

  /** Returns the name of the resolved variable that a `var()` expression reads. */
  findVariableName(varExpression: string): string | undefined {
    return this.variableNamesByExpression.get(varExpression);
  }

  private followLocalConstant(nodePath: NodePath<t.Node>): NodePath<t.Node> {
    if (!nodePath.isIdentifier()) return nodePath;

    const binding = nodePath.scope.getBinding(nodePath.node.name);
    if (!binding?.constant || !binding.path.isVariableDeclarator()) {
      return nodePath;
    }
    return binding.path.get("init") as NodePath<t.Node>;
  }

  resolveExportTarget(
    fromFile: string,
    specifier: string,
    exportName: string
  ): ResolvedExportTarget | undefined {
    const resolvedPath = this.resolveModulePath(fromFile, specifier);
    if (!resolvedPath) return undefined;

    return this.resolveExportFromFile(resolvedPath, exportName);
  }

  resolveNamespaceTargets(
    fromFile: string,
    specifier: string
  ): Map<string, ResolvedExportTarget> | undefined {
    const resolvedPath = this.resolveModulePath(fromFile, specifier);
    if (!resolvedPath) return undefined;

    return this.resolveNamespaceFromFile(resolvedPath);
  }

  resolveThemeDefinitionsInModule(
    fromFile: string,
    specifier: string
  ): ResolvedThemeDefinition[] {
    const resolvedPath = this.resolveModulePath(fromFile, specifier);
    if (!resolvedPath) return [];

    return this.collectThemeDefinitionsFromFile(resolvedPath, new Set());
  }

  private collectThemeDefinitionsFromFile(
    filePath: string,
    visited: Set<string>
  ): ResolvedThemeDefinition[] {
    if (visited.has(filePath)) return [];
    visited.add(filePath);

    const parsed = this.getParsedModule(filePath);
    if (!parsed || parsed.jsonValue !== undefined) {
      return [];
    }

    const definitions: ResolvedThemeDefinition[] = parsed.themeCalls.map(
      (argPath) => ({ filePath, argPath })
    );

    const linkedSpecifiers = new Set<string>([
      ...parsed.wildcardReExports,
      ...Array.from(parsed.reExports.values()).map((entry) => entry.source),
      ...Array.from(parsed.namespaceReExports.values()),
    ]);

    for (const linkedSpecifier of linkedSpecifiers) {
      const linkedPath = this.resolveModulePath(filePath, linkedSpecifier);
      if (!linkedPath) continue;
      definitions.push(
        ...this.collectThemeDefinitionsFromFile(linkedPath, visited)
      );
    }

    return definitions;
  }

  private resolveModulePath(
    fromFile: string,
    specifier: string
  ): string | undefined {
    if (!isRelativeSpecifier(specifier)) return undefined;

    const basePath = path.resolve(path.dirname(fromFile), specifier);
    if (this.fileSystem.exists(basePath)) {
      return basePath;
    }

    const ext = path.extname(basePath);
    const tsAlternatives = JS_TO_TS_EXTENSION_MAP[ext];
    if (tsAlternatives) {
      const stem = basePath.slice(0, -ext.length);
      for (const tsExt of tsAlternatives) {
        const candidate = `${stem}${tsExt}`;
        if (this.fileSystem.exists(candidate)) {
          return candidate;
        }
      }
    }

    for (const candidateExt of RESOLVABLE_EXTENSIONS) {
      const candidate = `${basePath}${candidateExt}`;
      if (this.fileSystem.exists(candidate)) {
        return candidate;
      }
    }

    for (const candidateExt of RESOLVABLE_EXTENSIONS) {
      const candidate = path.join(basePath, `index${candidateExt}`);
      if (this.fileSystem.exists(candidate)) {
        return candidate;
      }
    }

    return undefined;
  }

  private resolveExportFromFile(
    filePath: string,
    exportName: string
  ): ResolvedExportTarget | undefined {
    const resolvingKey = `${filePath}::${exportName}`;
    if (this.resolvingKeys.has(resolvingKey)) {
      return undefined;
    }

    this.resolvingKeys.add(resolvingKey);
    try {
      const parsed = this.getParsedModule(filePath);
      if (!parsed) return undefined;

      if (parsed.jsonValue !== undefined) {
        return this.resolveJsonExport(parsed.jsonValue, exportName);
      }

      const directNode = parsed.exports.get(exportName);
      if (directNode) {
        return { kind: "ast", nodePath: directNode, filePath };
      }

      const reExport = parsed.reExports.get(exportName);
      if (reExport) {
        return this.resolveExportTarget(
          filePath,
          reExport.source,
          reExport.importedName
        );
      }

      const namespaceReExport = parsed.namespaceReExports.get(exportName);
      if (namespaceReExport) {
        const targets = this.resolveNamespaceTargets(
          filePath,
          namespaceReExport
        );
        return targets ? { kind: "namespace", targets } : undefined;
      }

      if (exportName !== "default") {
        for (const wildcardSource of parsed.wildcardReExports) {
          const resolved = this.resolveExportTarget(
            filePath,
            wildcardSource,
            exportName
          );
          if (resolved !== undefined) {
            return resolved;
          }
        }
      }

      return undefined;
    } finally {
      this.resolvingKeys.delete(resolvingKey);
    }
  }

  private resolveNamespaceFromFile(
    filePath: string
  ): Map<string, ResolvedExportTarget> | undefined {
    const resolvingKey = `${filePath}::*`;
    if (this.resolvingKeys.has(resolvingKey)) {
      return undefined;
    }

    this.resolvingKeys.add(resolvingKey);
    try {
      const parsed = this.getParsedModule(filePath);
      if (!parsed) return undefined;

      const result = new Map<string, ResolvedExportTarget>();

      if (parsed.jsonValue !== undefined) {
        if (isPlainObject(parsed.jsonValue)) {
          for (const [key, value] of Object.entries(parsed.jsonValue)) {
            result.set(key, { kind: "json", value });
          }
        }
        return result;
      }

      for (const wildcardSource of parsed.wildcardReExports) {
        const wildcardTargets = this.resolveNamespaceTargets(
          filePath,
          wildcardSource
        );
        if (wildcardTargets) {
          for (const [key, target] of wildcardTargets) {
            result.set(key, target);
          }
        }
      }

      for (const [name, nodePath] of parsed.exports) {
        if (name === "default") continue;
        result.set(name, { kind: "ast", nodePath, filePath });
      }

      for (const [name, reExport] of parsed.reExports) {
        if (name === "default") continue;
        const target = this.resolveExportTarget(
          filePath,
          reExport.source,
          reExport.importedName
        );
        if (target) {
          result.set(name, target);
        }
      }

      return result;
    } finally {
      this.resolvingKeys.delete(resolvingKey);
    }
  }

  private resolveJsonExport(
    jsonValue: unknown,
    exportName: string
  ): ResolvedExportTarget | undefined {
    if (exportName === "default") {
      return { kind: "json", value: jsonValue };
    }
    if (isPlainObject(jsonValue) && exportName in jsonValue) {
      return { kind: "json", value: jsonValue[exportName] };
    }
    return undefined;
  }

  private getParsedModule(filePath: string): ParsedModule | null {
    if (this.parsedModules.has(filePath)) {
      return this.parsedModules.get(filePath) ?? null;
    }

    const parsed = this.parseModule(filePath);
    this.parsedModules.set(filePath, parsed);
    return parsed;
  }

  private parseModule(filePath: string): ParsedModule | null {
    let code: string;
    try {
      code = this.fileSystem.readFile(filePath);
    } catch {
      return null;
    }

    if (filePath.endsWith(".json")) {
      try {
        return {
          vaporImports: new ImportRegistry(),
          exports: new Map(),
          reExports: new Map(),
          namespaceReExports: new Map(),
          wildcardReExports: [],
          themeCalls: [],
          jsonValue: JSON.parse(code) as unknown,
        };
      } catch {
        return null;
      }
    }

    let ast: t.File | null;
    try {
      ast = parseSync(code, {
        filename: filePath,
        sourceType: "module",
        plugins: [getSyntaxPlugin(filePath)],
      });
    } catch {
      return null;
    }

    if (!ast) return null;

    const vaporImports = new ImportRegistry();
    const moduleRecord: ParsedModule = {
      vaporImports,
      exports: new Map(),
      reExports: new Map(),
      namespaceReExports: new Map(),
      wildcardReExports: [],
      themeCalls: [],
    };

    const programPath = this.findProgramPath(ast);
    if (!programPath) return null;

    for (const statementPath of programPath.get("body")) {
      if (statementPath.isImportDeclaration()) {
        this.collectVaporImports(statementPath, vaporImports);
      } else if (statementPath.isExportNamedDeclaration()) {
        this.collectNamedExport(statementPath, programPath, moduleRecord);
      } else if (statementPath.isExportDefaultDeclaration()) {
        this.collectDefaultExport(statementPath, moduleRecord);
      } else if (statementPath.isExportAllDeclaration()) {
        moduleRecord.wildcardReExports.push(statementPath.node.source.value);
      }
    }

    if (vaporImports.hasImport("defineTheme")) {
      programPath.traverse({
        CallExpression(callPath) {
          if (!vaporImports.isCallTo(callPath, "defineTheme")) return;
          const firstArg = callPath.get("arguments")[0];
          if (firstArg && firstArg.isObjectExpression()) {
            moduleRecord.themeCalls.push(firstArg);
          }
        },
      });
    }

    return moduleRecord;
  }

  private collectVaporImports(
    statementPath: NodePath<t.ImportDeclaration>,
    vaporImports: ImportRegistry
  ): void {
    if (statementPath.node.source.value !== "vaporcss") return;

    for (const specifier of statementPath.get("specifiers")) {
      if (specifier.isImportSpecifier()) {
        const importedName = getExportedName(specifier.node.imported);
        vaporImports.registerImport(importedName, specifier.node.local.name);
      } else if (specifier.isImportNamespaceSpecifier()) {
        vaporImports.registerNamespace(specifier.node.local.name);
        vaporImports.registerImport("defineTheme");
      }
    }
  }

  private findProgramPath(ast: t.File): NodePath<t.Program> | null {
    let programPath: NodePath<t.Program> | null = null;
    traverse(ast, {
      Program(program) {
        programPath = program;
        program.stop();
      },
    });
    return programPath;
  }

  private collectNamedExport(
    statementPath: NodePath<t.ExportNamedDeclaration>,
    programPath: NodePath<t.Program>,
    moduleRecord: ParsedModule
  ): void {
    const source = statementPath.node.source?.value;
    if (source) {
      for (const specifier of statementPath.node.specifiers) {
        if (t.isExportSpecifier(specifier)) {
          const exportedName = getExportedName(specifier.exported);
          moduleRecord.reExports.set(exportedName, {
            source,
            importedName: specifier.local.name,
          });
        } else if (t.isExportNamespaceSpecifier(specifier)) {
          moduleRecord.namespaceReExports.set(
            specifier.exported.name,
            source
          );
        }
      }
      return;
    }

    const declaration = statementPath.get("declaration");
    if (declaration.isVariableDeclaration()) {
      for (const declarator of declaration.get("declarations")) {
        if (!declarator.isVariableDeclarator()) continue;
        const id = declarator.node.id;
        if (!t.isIdentifier(id)) continue;
        const binding = programPath.scope.getBinding(id.name);
        if (!binding?.constant) continue;
        const init = declarator.get("init");
        if (init.node) {
          moduleRecord.exports.set(id.name, init as NodePath<t.Node>);
        }
      }
      return;
    }

    for (const specifier of statementPath.node.specifiers) {
      if (!t.isExportSpecifier(specifier)) continue;
      const localName = specifier.local.name;
      const exportedName = getExportedName(specifier.exported);
      const binding = programPath.scope.getBinding(localName);
      if (!binding) continue;

      if (binding.path.isVariableDeclarator()) {
        if (!binding.constant) continue;
        const init = binding.path.get("init");
        if (init.node) {
          moduleRecord.exports.set(exportedName, init as NodePath<t.Node>);
        }
        continue;
      }

      this.collectImportedReExport(binding.path, exportedName, moduleRecord);
    }
  }

  private collectImportedReExport(
    bindingPath: NodePath<t.Node>,
    exportedName: string,
    moduleRecord: ParsedModule
  ): void {
    const parent = bindingPath.parentPath;
    if (!parent?.isImportDeclaration()) return;

    const importSource = parent.node.source.value;
    if (bindingPath.isImportSpecifier()) {
      const importedName = getExportedName(bindingPath.node.imported);
      moduleRecord.reExports.set(exportedName, {
        source: importSource,
        importedName,
      });
    } else if (bindingPath.isImportDefaultSpecifier()) {
      moduleRecord.reExports.set(exportedName, {
        source: importSource,
        importedName: "default",
      });
    } else if (bindingPath.isImportNamespaceSpecifier()) {
      moduleRecord.namespaceReExports.set(exportedName, importSource);
    }
  }

  private collectDefaultExport(
    statementPath: NodePath<t.ExportDefaultDeclaration>,
    moduleRecord: ParsedModule
  ): void {
    const declaration = statementPath.get("declaration");
    if (declaration.isExpression()) {
      moduleRecord.exports.set("default", declaration);
    }
  }
}
