import { StateManager } from "../lib/state";
import * as t from "@babel/types";
import type { NodePath } from "@babel/core";
import { hash, kebabize } from "../lib/utils";
import { isObject } from "../lib/utils";

export function parseDefineStyles(
  path: NodePath<t.CallExpression>,
  state: StateManager
) {



  // we only care about the first argument
  const arg = path.get("arguments")[0];

  if (!arg.isObjectExpression()) return;

  const plainObject = parseStylesIntoPlainObject(arg, state);

  const r = {} as any;

  /**
   * loop over each defined classname in the style object
   * and generate rules and classnames for each
   */
  for (const clsName in plainObject) {
    const c: string[] = [clsName];

    r[clsName] = c;

    const rules = plainObjectToRules(plainObject[clsName])

    for (const rule of rules) {
      if(!state.hasRule(rule[0])) state.addRule(rule);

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
 * 
 * @param plainObject 
 * @param state 
 * @description parses a plain CSS in JS object and creates CSS definitions which are added to states rule list and returns rules tuple [classname, cssrule]
 */
function plainObjectToRules(plainObject: Record<any, any>, selector: string = ''): [string,string][]{
  let s:[string,string][] = []

  for (const property in plainObject) {
    const value = plainObject[property];

    if(isObject(value) && !Array.isArray(value)){
      selector += property.replace('&', '')
      s.push(...plainObjectToRules(value, selector))
      continue
    }

    const key = kebabize(property);

    let body = ""

    if(Array.isArray(value)){
      for(let i of value) {
        body += `${key}:${i};`
      }
    } else {
      body += `${key}:${String(value)};`
    }

    const h = `vpr-${hash(key, String(value))}`;

    s.push([h, `.${h}${selector}{${body}}`.replace('&', '')])
  }

  return s
}


/**
 * tranverse tree and create a plainObject from the ast
 */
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


/**
 * Recursively evaluate ast object build object short at array or primative
 */
function evaluate(path: NodePath<any>, state:StateManager): any {
  const obj: Record<string, any> = {};


  if (path.isStringLiteral() || path.isNumericLiteral()) {
    return path.node.value;
  }

  if (path.isArrayExpression()) {
    const elements = path.get("elements");
    return elements.map((e)=>evaluate(e, state)).reverse()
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


