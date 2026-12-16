import type { NodePath } from "@babel/core";
import type * as t from "@babel/types";
import { isPlainObject } from "@vaporcss/core";

export class AstStyleEvaluator {
  evaluateObject(path: NodePath<t.ObjectExpression>): Record<string, any> {
    const obj: Record<string, any> = {};

    for (const property of path.get("properties")) {
      if (property.isSpreadElement()) {
        const spreadValue = this.evaluateNode(
          property.get("argument") as NodePath<t.Node>
        );
        if (!isPlainObject(spreadValue)) {
          throw new Error(
            `AstStyleEvaluator: unsupported spread expression "${property.get("argument").node.type}" in defineStyles`
          );
        }
        Object.assign(obj, spreadValue);
        continue;
      }

      if (!property.isObjectProperty()) continue;

      const key = this.extractKey(property);
      if (!key) continue;

      obj[key] = this.evaluateNode(property.get("value") as NodePath<t.Node>);
    }

    return obj;
  }

  private evaluateNode(path: NodePath<t.Node>): any {
    if (path.isArrayExpression()) {
      const result: any[] = [];
      for (const element of path.get("elements")) {
        if (element.node == null) {
          throw new Error(
            'AstStyleEvaluator: unsupported expression type "EmptyElement" in defineStyles'
          );
        }
        if (element.isSpreadElement()) {
          const spreadValue = this.evaluateNode(
            element.get("argument") as NodePath<t.Node>
          );
          if (!Array.isArray(spreadValue)) {
            throw new Error(
              `AstStyleEvaluator: unsupported spread expression "${element.get("argument").node.type}" in defineStyles`
            );
          }
          result.push(...spreadValue);
          continue;
        }
        result.push(this.evaluateNode(element as NodePath<t.Node>));
      }
      return result;
    }

    if (path.isObjectExpression()) {
      return this.evaluateObject(path);
    }

    const evaluated = path.evaluate();
    if (evaluated.confident && this.isSupportedValue(evaluated.value)) {
      return evaluated.value;
    }

    throw new Error(
      `AstStyleEvaluator: unsupported expression type "${path.node.type}" in defineStyles`
    );
  }

  private isSupportedValue(value: unknown): boolean {
    if (typeof value === "string" || typeof value === "number") {
      return true;
    }
    if (Array.isArray(value)) {
      return value.every(
        (item) => typeof item === "string" || typeof item === "number"
      );
    }
    return isPlainObject(value);
  }

  private extractKey(property: NodePath<t.ObjectProperty>): string {
    const keyNode = property.get("key");
    if (!property.node.computed) {
      if (keyNode.isIdentifier()) {
        return keyNode.node.name;
      }
      if (keyNode.isStringLiteral() || keyNode.isNumericLiteral()) {
        return String(keyNode.node.value);
      }
      return "";
    }

    const evaluated = keyNode.evaluate();
    if (
      evaluated.confident &&
      (typeof evaluated.value === "string" || typeof evaluated.value === "number")
    ) {
      return String(evaluated.value);
    }

    throw new Error(
      `AstStyleEvaluator: unsupported computed key "${keyNode.node.type}" in defineStyles`
    );
  }
}
