import { StateManager } from "../lib/state";
import * as t from "@babel/types";
import type { NodePath } from "@babel/core";
import { hash, kebabize, isObject } from "../lib/utils";

export function parseDefineStyles(
  path: NodePath<t.CallExpression>,
  state: StateManager
) {
  // we only care about the first argument
  const arg = path.get("arguments")[0];

  if (!arg || !arg.isObjectExpression()) return;

  const plainObject = parseStylesIntoPlainObject(arg, state);
  const r: Record<string, string> = {};

  /**
   * loop over each defined classname in the style object
   * and generate rules and classnames for each
   */
  for (const clsName in plainObject) {
    const c: string[] = [clsName];
    const rules = plainObjectToRules(plainObject[clsName]);

    for (const rule of rules) {
      if (!state.hasRule(rule[0])) state.addRule(rule);
      c.push(rule[0]);
    }

    r[clsName] = c.join(" ");
  }

  const properties = Object.keys(r).map((k) => {
    return t.objectProperty(t.identifier(k), t.stringLiteral(r[k]));
  });

  path.replaceWith(t.objectExpression(properties));
}

/**
 * @param plainObject
 * @param selector
 * @param atRules
 * @description parses a plain CSS in JS object and creates CSS definitions, returning [classname, cssrule] tuples
 */
function plainObjectToRules(
  plainObject: Record<string, any>,
  selector = "",
  atRules: string[] = []
): [string, string][] {
  const s: [string, string][] = [];

  for (const property in plainObject) {
    const value = plainObject[property];

    if (isObject(value) && !Array.isArray(value)) {
      if (property.startsWith("@")) {
        s.push(...plainObjectToRules(value, selector, [...atRules, property]));
      } else {
        const nextSelector = selector + property.replace(/&/g, "");
        s.push(...plainObjectToRules(value, nextSelector, atRules));
      }
      continue;
    }

    const key = kebabize(property);
    let body = "";

    if (Array.isArray(value)) {
      for (const i of value) {
        body += `${key}:${i};`;
      }
    } else {
      body += `${key}:${String(value)};`;
    }

    const hashInput =
      selector || atRules.length > 0
        ? `${atRules.join("")}${selector}:${String(value)}`
        : String(value);

    const h = `vpr-${hash(key, hashInput)}`;

    let css = `.${h}${selector}{${body}}`;
    for (let i = atRules.length - 1; i >= 0; i--) {
      css = `${atRules[i]}{${css}}`;
    }

    s.push([h, css]);
  }

  return s;
}

/**
 * traverse tree and create a plainObject from the ast
 */
function parseStylesIntoPlainObject(
  path: NodePath<t.ObjectExpression>,
  state: StateManager
): Record<string, any> {
  const obj: Record<string, any> = {};

  for (const property of path.get("properties")) {
    if (!property.isObjectProperty()) continue;

    const keyNode = property.get("key");
    const key = keyNode.isIdentifier()
      ? keyNode.node.name
      : keyNode.isStringLiteral()
        ? keyNode.node.value
        : "";

    if (!key) continue;

    const value = evaluate(property.get("value") as NodePath<t.Node>, state);
    obj[key] = value;
  }

  return obj;
}

/**
 * Recursively evaluate ast object, stopping at array or primitive
 */
function evaluate(path: NodePath<any>, state: StateManager): any {
  const obj: Record<string, any> = {};

  if (path.isStringLiteral() || path.isNumericLiteral()) {
    return path.node.value;
  }

  if (path.isArrayExpression()) {
    const elements = path.get("elements");
    return elements.map((e) => evaluate(e, state)).reverse();
  }

  if (path.isObjectExpression()) {
    for (const prop of path.get("properties")) {
      if (!prop.isObjectProperty()) continue;

      const keyNode = prop.get("key");

      const key = keyNode.isIdentifier()
        ? keyNode.node.name
        : keyNode.isStringLiteral() || keyNode.isNumericLiteral()
          ? String(keyNode.node.value)
          : "";

      if (!key) continue;

      obj[key] = evaluate(prop.get("value") as NodePath<any>, state);
    }
  }

  return obj;
}
