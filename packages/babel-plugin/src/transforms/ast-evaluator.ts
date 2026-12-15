import type { NodePath } from "@babel/core";
import * as t from "@babel/types";

export class AstStyleEvaluator {
  evaluateObject(path: NodePath<t.ObjectExpression>): Record<string, any> {
    const obj: Record<string, any> = {};

    for (const property of path.get("properties")) {
      if (!property.isObjectProperty()) continue;

      const key = this.extractKey(property.get("key"));
      if (!key) continue;

      obj[key] = this.evaluateNode(property.get("value") as NodePath<t.Node>);
    }

    return obj;
  }

  private evaluateNode(path: NodePath<t.Node>): any {
    if (path.isStringLiteral() || path.isNumericLiteral()) {
      return path.node.value;
    }

    if (path.isArrayExpression()) {
      return path
        .get("elements")
        .map((element) => this.evaluateNode(element as NodePath<t.Node>));
    }

    if (path.isObjectExpression()) {
      return this.evaluateObject(path);
    }

    throw new Error(
      `AstStyleEvaluator: unsupported expression type "${path.node.type}" in defineStyles`
    );
  }

  private extractKey(keyNode: NodePath<any>): string {
    if (keyNode.isIdentifier()) {
      return keyNode.node.name;
    }
    if (keyNode.isStringLiteral() || keyNode.isNumericLiteral()) {
      return String(keyNode.node.value);
    }
    return "";
  }
}
