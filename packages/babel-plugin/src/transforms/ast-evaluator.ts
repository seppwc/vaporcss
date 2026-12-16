import type { NodePath } from "@babel/core";
import type * as t from "@babel/types";
import {
  isPlainObject,
  type StyleDeclarations,
  type StyleDeclarationValue,
} from "@vaporcss/core";

export class AstStyleEvaluator {
  evaluateObject(
    path: NodePath<t.ObjectExpression>
  ): Record<string, StyleDeclarations> {
    return this.evaluateObjectNode(path) as Record<string, StyleDeclarations>;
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

  private evaluateObjectSpread(
    property: NodePath<t.SpreadElement>
  ): StyleDeclarations {
    const argument = property.get("argument") as NodePath<t.Node>;
    const spreadValue = this.evaluateNode(argument);

    if (!isPlainObject(spreadValue)) {
      throw argument.buildCodeFrameError(
        `AstStyleEvaluator: unsupported spread expression "${argument.node.type}" in defineStyles`
      );
    }

    return spreadValue;
  }

  private evaluateNode(path: NodePath<t.Node>): StyleDeclarationValue {
    if (path.isArrayExpression()) {
      return this.evaluateArrayExpression(path);
    }

    if (path.isObjectExpression()) {
      return this.evaluateObjectNode(path);
    }

    if (path.isMemberExpression()) {
      const resolved = this.resolveMemberExpression(path);
      if (resolved !== undefined) {
        return resolved;
      }
    }

    const evaluated = path.evaluate();
    if (evaluated.confident && this.isSupportedValue(evaluated.value)) {
      return evaluated.value;
    }

    throw path.buildCodeFrameError(
      `AstStyleEvaluator: unsupported expression type "${path.node.type}" in defineStyles`
    );
  }

  private evaluateArrayExpression(
    path: NodePath<t.ArrayExpression>
  ): Array<string | number> {
    const result: Array<string | number> = [];

    for (const element of path.get("elements")) {
      this.appendArrayElement(result, element, path);
    }

    return result;
  }

  private appendArrayElement(
    result: Array<string | number>,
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
      const spreadValue = this.evaluateNode(argument);
      if (!this.isPrimitiveArray(spreadValue)) {
        throw argument.buildCodeFrameError(
          `AstStyleEvaluator: unsupported spread expression "${argument.node.type}" in defineStyles`
        );
      }
      result.push(...spreadValue);
      return;
    }

    const evaluatedElement = this.evaluateNode(element as NodePath<t.Node>);
    if (
      typeof evaluatedElement !== "string" &&
      typeof evaluatedElement !== "number"
    ) {
      throw element.buildCodeFrameError(
        `AstStyleEvaluator: unsupported expression type "${element.node.type}" in defineStyles`
      );
    }
    result.push(evaluatedElement);
  }

  private isPrimitiveArray(value: unknown): value is Array<string | number> {
    return (
      Array.isArray(value) &&
      value.every((item) => typeof item === "string" || typeof item === "number")
    );
  }

  private isSupportedValue(value: unknown): value is StyleDeclarationValue {
    if (typeof value === "string" || typeof value === "number") {
      return true;
    }
    if (this.isPrimitiveArray(value)) {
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
    const keyNode = property.get("key");
    if (!property.node.computed) {
      return this.extractStaticKey(keyNode);
    }

    const evaluated = keyNode.evaluate();
    if (
      evaluated.confident &&
      (typeof evaluated.value === "string" || typeof evaluated.value === "number")
    ) {
      return String(evaluated.value);
    }

    if (keyNode.isMemberExpression()) {
      const resolved = this.resolveMemberExpression(keyNode);
      if (typeof resolved === "string" || typeof resolved === "number") {
        return String(resolved);
      }
    }

    throw keyNode.buildCodeFrameError(
      `AstStyleEvaluator: unsupported computed key "${keyNode.node.type}" in defineStyles`
    );
  }

  private extractStaticKey(keyNode: NodePath<t.Node>): string {
    if (keyNode.isIdentifier()) {
      return keyNode.node.name;
    }
    if (keyNode.isStringLiteral() || keyNode.isNumericLiteral()) {
      return String(keyNode.node.value);
    }
    return "";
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
        const evaluatedProp = propPath.evaluate();
        if (
          !evaluatedProp.confident ||
          (typeof evaluatedProp.value !== "string" &&
            typeof evaluatedProp.value !== "number")
        ) {
          return undefined;
        }
        segments.unshift(String(evaluatedProp.value));
      }
      current = current.get("object");
    }

    if (!current.isIdentifier()) return undefined;

    const binding = current.scope.getBinding(current.node.name);
    if (!binding?.constant || !binding.path.isVariableDeclarator()) {
      return undefined;
    }

    const init = binding.path.get("init");
    if (!init || !init.isObjectExpression()) return undefined;

    let value: StyleDeclarationValue = this.evaluateObjectNode(init);
    for (const segment of segments) {
      if (!isPlainObject(value) || !(segment in value)) {
        return undefined;
      }
      value = value[segment]!;
    }

    return this.isSupportedValue(value) ? value : undefined;
  }
}
