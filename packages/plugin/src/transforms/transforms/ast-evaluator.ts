import type { NodePath } from "@babel/core";
import * as t from "@babel/types";
import {
  isPlainObject,
  type GlobalStylesInput,
  type StyleDeclarations,
  type StyleDeclarationValue,
  type ThemeInput,
  type VariantInput,
} from "@vaporcss/core";
import {
  ModuleConstantResolver,
  type ResolvedExportTarget,
} from "../../lib/module-constant-resolver";

export interface AstStyleEvaluatorOptions {
  filename?: string;
  moduleResolver?: ModuleConstantResolver;
  allowObjectArrays?: boolean;
  allowBooleans?: boolean;
}

function unwrapExpression(path: NodePath<t.Node>): NodePath<t.Node> {
  let current = path;
  while (
    current.isTSAsExpression() ||
    current.isTSSatisfiesExpression() ||
    current.isTSNonNullExpression() ||
    current.isTSTypeAssertion() ||
    current.isParenthesizedExpression()
  ) {
    current = current.get("expression");
  }
  return current;
}

function getImportedExportName(node: t.Identifier | t.StringLiteral): string {
  return t.isIdentifier(node) ? node.name : node.value;
}

export class AstStyleEvaluator {
  private readonly filename?: string;
  private readonly moduleResolver?: ModuleConstantResolver;
  private readonly allowObjectArrays: boolean;
  private readonly allowBooleans: boolean;
  private readonly activeNodes = new Set<t.Node>();

  constructor(options: AstStyleEvaluatorOptions = {}) {
    this.filename = options.filename;
    this.moduleResolver =
      options.moduleResolver ??
      (options.filename ? new ModuleConstantResolver() : undefined);
    this.allowObjectArrays = options.allowObjectArrays ?? false;
    this.allowBooleans = options.allowBooleans ?? false;
  }

  evaluateObject(
    path: NodePath<t.ObjectExpression>
  ): Record<string, StyleDeclarations> {
    return this.evaluateObjectNode(path) as Record<string, StyleDeclarations>;
  }

  evaluateGlobalObject(
    path: NodePath<t.ObjectExpression>
  ): GlobalStylesInput {
    return this.evaluateObjectNode(path) as unknown as GlobalStylesInput;
  }

  evaluateVariantObject(
    path: NodePath<t.ObjectExpression>
  ): VariantInput {
    return this.evaluateObjectNode(path) as unknown as VariantInput;
  }

  /** Returns `undefined` when the expression is not static. */
  evaluateExpression(
    path: NodePath<t.Node>
  ): StyleDeclarationValue | undefined {
    return this.tryEvaluateNode(path);
  }

  private withFilename(filename: string): AstStyleEvaluator {
    if (filename === this.filename) return this;
    return new AstStyleEvaluator({
      filename,
      moduleResolver: this.moduleResolver,
      allowObjectArrays: this.allowObjectArrays,
      allowBooleans: this.allowBooleans,
    });
  }

  private evaluateObjectNode(
    path: NodePath<t.ObjectExpression>
  ): StyleDeclarations {
    const obj: StyleDeclarations = {};

    for (const property of path.get("properties")) {
      if (property.isSpreadElement()) {
        Object.assign(obj, this.evaluateObjectSpread(property));
        continue;
      }

      if (!property.isObjectProperty()) continue;

      const key = this.extractKey(property);
      if (!key) continue;

      obj[key] = this.evaluateNode(property.get("value") as NodePath<t.Node>);
    }

    return obj;
  }

  private tryEvaluateObjectNode(
    path: NodePath<t.ObjectExpression>
  ): StyleDeclarations | undefined {
    const obj: StyleDeclarations = {};

    for (const property of path.get("properties")) {
      if (property.isSpreadElement()) {
        const argument = property.get("argument") as NodePath<t.Node>;
        const spreadValue = this.tryEvaluateNode(argument);
        if (!isPlainObject(spreadValue)) {
          return undefined;
        }
        Object.assign(obj, spreadValue);
        continue;
      }

      if (!property.isObjectProperty()) continue;

      const key = this.tryExtractKey(property);
      if (!key) continue;

      const value = this.tryEvaluateNode(
        property.get("value") as NodePath<t.Node>
      );
      if (value === undefined) {
        return undefined;
      }
      obj[key] = value;
    }

    return obj;
  }

  private evaluateObjectSpread(
    property: NodePath<t.SpreadElement>
  ): StyleDeclarations {
    const argument = property.get("argument") as NodePath<t.Node>;
    const spreadValue = this.tryEvaluateNode(argument);

    if (!isPlainObject(spreadValue)) {
      throw argument.buildCodeFrameError(
        `AstStyleEvaluator: unsupported spread expression "${argument.node.type}" in defineStyles`
      );
    }

    return spreadValue;
  }

  private evaluateNode(path: NodePath<t.Node>): StyleDeclarationValue {
    const target = unwrapExpression(path);
    if (target.isArrayExpression()) {
      return this.evaluateArrayExpression(target);
    }

    if (target.isObjectExpression()) {
      return this.evaluateObjectNode(target);
    }

    const value = this.tryEvaluateNode(target);
    if (value !== undefined) {
      return value;
    }

    throw path.buildCodeFrameError(
      `AstStyleEvaluator: unsupported expression type "${path.node.type}" in defineStyles`
    );
  }

  private tryEvaluateNode(
    path: NodePath<t.Node>
  ): StyleDeclarationValue | undefined {
    const target = unwrapExpression(path);
    if (this.activeNodes.has(target.node)) {
      return undefined;
    }

    this.activeNodes.add(target.node);
    try {
      if (target.isArrayExpression()) {
        return this.tryEvaluateArrayExpression(target);
      }

      if (target.isObjectExpression()) {
        return this.tryEvaluateObjectNode(target);
      }

      if (target.isMemberExpression()) {
        const resolved = this.resolveMemberExpression(target);
        if (resolved !== undefined) {
          return resolved;
        }
      }

      if (target.isIdentifier()) {
        const resolved = this.resolveIdentifier(target);
        if (resolved !== undefined) {
          return resolved;
        }
      }

      if (target.isCallExpression()) {
        const resolved = this.resolveMacroCall(target);
        if (resolved !== undefined) {
          return resolved;
        }
      }

      if (target.isTemplateLiteral()) {
        const resolved = this.evaluateTemplateLiteral(target);
        if (resolved !== undefined) {
          return resolved;
        }
      }

      if (target.isUnaryExpression()) {
        const resolved = this.evaluateUnaryExpression(target);
        if (resolved !== undefined) {
          return resolved;
        }
      }

      if (target.isBinaryExpression()) {
        const resolved = this.evaluateBinaryExpression(target);
        if (resolved !== undefined) {
          return resolved;
        }
      }

      const evaluated = target.evaluate();
      if (evaluated.confident && this.isSupportedValue(evaluated.value)) {
        return evaluated.value;
      }

      return undefined;
    } finally {
      this.activeNodes.delete(target.node);
    }
  }

  private evaluateArrayExpression(
    path: NodePath<t.ArrayExpression>
  ): Array<string | number> {
    const result: Array<string | number | StyleDeclarations> = [];

    for (const element of path.get("elements")) {
      this.appendArrayElement(result, element, path);
    }

    return result as Array<string | number>;
  }

  private tryEvaluateArrayExpression(
    path: NodePath<t.ArrayExpression>
  ): Array<string | number> | undefined {
    const result: Array<string | number | StyleDeclarations> = [];

    for (const element of path.get("elements")) {
      if (element.node == null) {
        return undefined;
      }

      if (element.isSpreadElement()) {
        const argument = element.get("argument") as NodePath<t.Node>;
        const spreadValue = this.tryEvaluateNode(argument);
        if (!this.isSupportedArray(spreadValue)) {
          return undefined;
        }
        result.push(...spreadValue);
        continue;
      }

      const evaluatedElement = this.tryEvaluateNode(
        element as NodePath<t.Node>
      );
      if (!this.isSupportedArrayElement(evaluatedElement)) {
        return undefined;
      }
      result.push(evaluatedElement);
    }

    return result as Array<string | number>;
  }

  private appendArrayElement(
    result: Array<string | number | StyleDeclarations>,
    element: NodePath<t.Node | null>,
    arrayPath: NodePath<t.ArrayExpression>
  ): void {
    if (element.node == null) {
      throw arrayPath.buildCodeFrameError(
        'AstStyleEvaluator: unsupported expression type "EmptyElement" in defineStyles'
      );
    }

    if (element.isSpreadElement()) {
      const argument = element.get("argument") as NodePath<t.Node>;
      const spreadValue = this.tryEvaluateNode(argument);
      if (!this.isSupportedArray(spreadValue)) {
        throw argument.buildCodeFrameError(
          `AstStyleEvaluator: unsupported spread expression "${argument.node.type}" in defineStyles`
        );
      }
      result.push(...spreadValue);
      return;
    }

    const evaluatedElement = this.tryEvaluateNode(element as NodePath<t.Node>);
    if (!this.isSupportedArrayElement(evaluatedElement)) {
      throw element.buildCodeFrameError(
        `AstStyleEvaluator: unsupported expression type "${element.node.type}" in defineStyles`
      );
    }
    result.push(evaluatedElement);
  }

  /** Evaluates a `defineVar` or `defineTheme` call that another file exports. */
  private resolveMacroCall(
    path: NodePath<t.CallExpression>
  ): StyleDeclarationValue | undefined {
    if (!this.filename || !this.moduleResolver) return undefined;

    if (this.moduleResolver.isCallTo(this.filename, path, "defineTheme")) {
      const themePath = path.get("arguments")[0];
      const themeInput = themePath?.isObjectExpression()
        ? this.tryEvaluateObjectNode(themePath)
        : undefined;
      return (
        themeInput &&
        (this.moduleResolver.compileTheme(
          this.filename,
          themeInput as ThemeInput
        ) as StyleDeclarations | undefined)
      );
    }

    return this.moduleResolver
      .resolveVariable(this.filename, path)
      ?.toVarExpression();
  }

  private evaluateTemplateLiteral(
    path: NodePath<t.TemplateLiteral>
  ): string | undefined {
    const quasis = path.node.quasis;
    const expressions = path.get("expressions");
    let result = quasis[0]?.value.cooked ?? "";

    for (let i = 0; i < expressions.length; i++) {
      const exprPath = expressions[i];
      if (!exprPath) return undefined;

      const value = this.tryEvaluateNode(exprPath as NodePath<t.Node>);
      if (typeof value !== "string" && typeof value !== "number") {
        return undefined;
      }

      result += String(value);
      result += quasis[i + 1]?.value.cooked ?? "";
    }

    return result;
  }

  private evaluateUnaryExpression(
    path: NodePath<t.UnaryExpression>
  ): string | number | undefined {
    const arg = this.tryEvaluateNode(path.get("argument") as NodePath<t.Node>);
    if (typeof arg !== "number" && typeof arg !== "string") {
      return undefined;
    }

    switch (path.node.operator) {
      case "-":
        return -Number(arg);
      case "+":
        return +Number(arg);
      case "~":
        return ~Number(arg);
      case "typeof":
        return typeof arg;
      default:
        return undefined;
    }
  }

  private evaluateBinaryExpression(
    path: NodePath<t.BinaryExpression>
  ): string | number | undefined {
    const left = this.tryEvaluateNode(path.get("left") as NodePath<t.Node>);
    const right = this.tryEvaluateNode(path.get("right") as NodePath<t.Node>);
    if (left === undefined || right === undefined) {
      return undefined;
    }

    if (
      path.node.operator === "+" &&
      (typeof left === "string" || typeof right === "string")
    ) {
      if (
        (typeof left === "string" || typeof left === "number") &&
        (typeof right === "string" || typeof right === "number")
      ) {
        return `${left}${right}`;
      }
      return undefined;
    }

    if (typeof left !== "number" || typeof right !== "number") {
      return undefined;
    }

    switch (path.node.operator) {
      case "+":
        return left + right;
      case "-":
        return left - right;
      case "*":
        return left * right;
      case "/":
        return left / right;
      case "%":
        return left % right;
      case "**":
        return left ** right;
      default:
        return undefined;
    }
  }

  private isPrimitiveValue(value: unknown): value is string | number {
    if (typeof value === "string" || typeof value === "number") {
      return true;
    }
    return this.allowBooleans && typeof value === "boolean";
  }

  private isSupportedArrayElement(
    value: unknown
  ): value is string | number | StyleDeclarations {
    if (this.isPrimitiveValue(value)) {
      return true;
    }
    return (
      this.allowObjectArrays &&
      isPlainObject(value) &&
      this.isStyleDeclarations(value)
    );
  }

  private isSupportedArray(
    value: unknown
  ): value is Array<string | number | StyleDeclarations> {
    return (
      Array.isArray(value) &&
      value.every((item) => this.isSupportedArrayElement(item))
    );
  }

  private isPrimitiveArray(value: unknown): value is Array<string | number> {
    return (
      Array.isArray(value) &&
      value.every((item) => this.isPrimitiveValue(item))
    );
  }

  private isSupportedValue(value: unknown): value is StyleDeclarationValue {
    if (this.isPrimitiveValue(value)) {
      return true;
    }
    if (this.isPrimitiveArray(value)) {
      return true;
    }
    if (this.allowObjectArrays && this.isSupportedArray(value)) {
      return true;
    }
    return isPlainObject(value) && this.isStyleDeclarations(value);
  }

  private isStyleDeclarations(
    value: Record<string, unknown>
  ): value is StyleDeclarations {
    return Object.values(value).every((entry) => this.isSupportedValue(entry));
  }

  private extractKey(property: NodePath<t.ObjectProperty>): string {
    const resolved = this.tryExtractKey(property);
    if (resolved !== undefined) {
      return resolved;
    }

    const keyNode = property.get("key");
    throw keyNode.buildCodeFrameError(
      `AstStyleEvaluator: unsupported computed key "${keyNode.node.type}" in defineStyles`
    );
  }

  private tryExtractKey(
    property: NodePath<t.ObjectProperty>
  ): string | undefined {
    const keyNode = property.get("key");
    if (!property.node.computed) {
      return this.extractStaticKey(keyNode);
    }

    const resolved = this.tryEvaluateNode(keyNode as NodePath<t.Node>);
    if (typeof resolved === "string") {
      return this.moduleResolver?.findVariableName(resolved) ?? resolved;
    }
    if (
      typeof resolved === "number" ||
      typeof resolved === "boolean"
    ) {
      return String(resolved);
    }

    return undefined;
  }

  private extractStaticKey(keyNode: NodePath<t.Node>): string {
    if (keyNode.isIdentifier()) {
      return keyNode.node.name;
    }
    if (
      keyNode.isStringLiteral() ||
      keyNode.isNumericLiteral() ||
      keyNode.isBooleanLiteral()
    ) {
      return String(keyNode.node.value);
    }
    return "";
  }

  private resolveIdentifier(
    path: NodePath<t.Identifier>,
    segments: string[] = []
  ): StyleDeclarationValue | undefined {
    const binding = path.scope.getBinding(path.node.name);
    if (!binding) return undefined;

    if (binding.path.isVariableDeclarator()) {
      if (!binding.constant) return undefined;
      const init = binding.path.get("init");
      if (!init.node) return undefined;
      return this.resolvePathSegments(init as NodePath<t.Node>, segments);
    }

    if (
      binding.path.isImportSpecifier() ||
      binding.path.isImportDefaultSpecifier() ||
      binding.path.isImportNamespaceSpecifier()
    ) {
      return this.resolveImportBinding(binding.path, segments);
    }

    return undefined;
  }

  private resolveImportBinding(
    bindingPath: NodePath<t.Node>,
    segments: string[]
  ): StyleDeclarationValue | undefined {
    if (!this.filename || !this.moduleResolver) return undefined;

    const importDecl = bindingPath.parentPath;
    if (!importDecl?.isImportDeclaration()) return undefined;

    const specifier = importDecl.node.source.value;

    if (bindingPath.isImportNamespaceSpecifier()) {
      if (segments.length === 0) {
        const targets = this.moduleResolver.resolveNamespaceTargets(
          this.filename,
          specifier
        );
        if (!targets) return undefined;
        return this.evaluateNamespaceTargets(targets);
      }

      const [exportName, ...restSegments] = segments;
      const target = this.moduleResolver.resolveExportTarget(
        this.filename,
        specifier,
        exportName!
      );
      return target
        ? this.evaluateExportTarget(target, restSegments)
        : undefined;
    }

    const exportName = bindingPath.isImportDefaultSpecifier()
      ? "default"
      : bindingPath.isImportSpecifier()
        ? getImportedExportName(bindingPath.node.imported)
        : undefined;

    if (!exportName) return undefined;

    const target = this.moduleResolver.resolveExportTarget(
      this.filename,
      specifier,
      exportName
    );
    return target ? this.evaluateExportTarget(target, segments) : undefined;
  }

  private evaluateExportTarget(
    target: ResolvedExportTarget,
    segments: string[]
  ): StyleDeclarationValue | undefined {
    if (target.kind === "json") {
      return this.pickSegments(target.value, segments);
    }

    if (target.kind === "namespace") {
      if (segments.length === 0) {
        return this.evaluateNamespaceTargets(target.targets);
      }
      const [exportName, ...restSegments] = segments;
      const nested = target.targets.get(exportName!);
      return nested ? this.evaluateExportTarget(nested, restSegments) : undefined;
    }

    return this.withFilename(target.filePath).resolvePathSegments(
      target.nodePath,
      segments
    );
  }

  private evaluateNamespaceTargets(
    targets: Map<string, ResolvedExportTarget>
  ): Record<string, StyleDeclarationValue> {
    const result: Record<string, StyleDeclarationValue> = {};
    for (const [name, target] of targets) {
      const value = this.evaluateExportTarget(target, []);
      if (value !== undefined) {
        result[name] = value;
      }
    }
    return result;
  }

  private resolveMemberExpression(
    path: NodePath<t.MemberExpression>
  ): StyleDeclarationValue | undefined {
    const segments: string[] = [];
    let current: NodePath<t.Node> = path;

    while (current.isMemberExpression()) {
      const propPath = current.get("property");
      if (!current.node.computed && propPath.isIdentifier()) {
        segments.unshift(propPath.node.name);
      } else {
        const evaluatedProp = this.tryEvaluateNode(propPath as NodePath<t.Node>);
        if (
          typeof evaluatedProp !== "string" &&
          typeof evaluatedProp !== "number"
        ) {
          return undefined;
        }
        segments.unshift(String(evaluatedProp));
      }
      current = unwrapExpression(current.get("object"));
    }

    return this.resolvePathSegments(current, segments);
  }

  private resolvePathSegments(
    nodePath: NodePath<t.Node>,
    segments: string[]
  ): StyleDeclarationValue | undefined {
    const target = unwrapExpression(nodePath);
    if (segments.length === 0) {
      return this.tryEvaluateNode(target);
    }

    if (target.isIdentifier()) {
      return this.resolveIdentifier(target, segments);
    }

    if (target.isObjectExpression() && !this.hasSpreadElement(target)) {
      const propertyPath = this.findObjectProperty(target, segments[0]!);
      if (!propertyPath) return undefined;

      return this.resolvePathSegments(
        propertyPath.get("value") as NodePath<t.Node>,
        segments.slice(1)
      );
    }

    const baseValue = this.tryEvaluateNode(target);
    if (baseValue === undefined) return undefined;

    return this.pickSegments(baseValue, segments);
  }

  private hasSpreadElement(path: NodePath<t.ObjectExpression>): boolean {
    return path.get("properties").some((prop) => prop.isSpreadElement());
  }

  private findObjectProperty(
    path: NodePath<t.ObjectExpression>,
    key: string
  ): NodePath<t.ObjectProperty> | undefined {
    let matched: NodePath<t.ObjectProperty> | undefined;
    for (const property of path.get("properties")) {
      if (!property.isObjectProperty()) continue;
      if (this.tryExtractKey(property) === key) {
        matched = property;
      }
    }
    return matched;
  }

  private pickSegments(
    baseValue: unknown,
    segments: string[]
  ): StyleDeclarationValue | undefined {
    let current: unknown = baseValue;
    for (const segment of segments) {
      if (isPlainObject(current) && segment in current) {
        current = current[segment];
        continue;
      }
      if (Array.isArray(current)) {
        const index = Number(segment);
        if (
          Number.isInteger(index) &&
          index >= 0 &&
          index < current.length &&
          String(index) === segment
        ) {
          current = current[index];
          continue;
        }
      }
      return undefined;
    }

    return this.isSupportedValue(current) ? current : undefined;
  }
}
