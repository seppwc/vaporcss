import { StateManager } from "../lib/state";
import * as t from "@babel/types";
import type { NodePath } from "@babel/core";
import { hash, kebabize } from "../lib/utils";

export function parseDefineStyles(
  path: NodePath<t.CallExpression>,
  state: StateManager
) {
  // we only care about the first argument
  const arg = path.get("arguments")[0];

  if (!arg.isObjectExpression()) return;

  const plainObject = parseStylesIntoPlainObject(arg, state);

  const r = {} as any;

  for (const clsName in plainObject) {
    const c: string[] = [clsName];

    r[clsName] = c;

    for (const property in plainObject[clsName]) {
      const value = plainObject[clsName][property];

      const key = kebabize(property);
      const valueString = String(value);

      const h = `vpr-${hash(key, valueString)}`;

      if (!state.hasRule(h)) {
        state.addRule([h, `.${h}{${key}: ${valueString};}`]);
      }

      c.push(h);
    }

    r[clsName] = c.join(" ");
  }

  const properties = Object.keys(r).map((k) => {
    return t.objectProperty(t.identifier(k), t.stringLiteral(r[k]));
  });

  path.replaceWith(t.objectExpression(properties));

}

function parseStylesIntoPlainObject(
  path: NodePath<t.ObjectExpression>,
  state: StateManager
): Record<string, any> {
  const obj: any = {};

  for (const property of path.get("properties")) {
    const key = (property.get("key") as any).node.name;
    const value = evaluate(property.get("value") as NodePath<t.Node>, state);

    obj[key] = value;
  }

  return obj;
}

function evaluate(path: NodePath<any>, state:StateManager): any {
  const obj: Record<string, any> = {};

  if (path.isStringLiteral() || path.isNumericLiteral()) {
    return path.node.value;
  }

  if (path.isArrayExpression()) {
    const elements = path.get("elements");
    return elements.map((e)=>evaluate(e, state));
  }

  if (path.isObjectExpression()) {
    for (const prop of path.get("properties")) {
      const keyNode = prop.get("key") as NodePath<
        t.StringLiteral | t.Identifier
      >;

      const key = keyNode.isIdentifier()
        ? keyNode.node.name
        : keyNode.isStringLiteral() || keyNode.isNumericLiteral()
          ? keyNode.node.value
          : "";

      if (!key) continue;

      obj[key] = evaluate(prop.get("value") as NodePath<any>, state);
    }
  }

  return obj;
}

export function transformDefineStyles() {}
