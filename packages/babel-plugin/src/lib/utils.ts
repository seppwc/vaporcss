import { NodePath } from "@babel/core";
import * as t from '@babel/types'
import { StateManager } from "./state";

export function hash(key: string, value: string): string {
  const s = key + value;
  let a = 1;
  let c = 0;
  let h;
  let o;
  if (s) {
    a = 0;
    for (h = s.length - 1; h >= 0; h--) {
      o = s.charCodeAt(h);
      a = ((a << 6) & 268435455) + o + (o << 14);
      c = a & 266338304;
      a = c !== 0 ? a ^ (c >> 21) : a;
    }
  }
  return a.toString(16);
}

export const kebabize = (str: string) =>
  str.replace(
    /[A-Z]+(?![a-z])|[A-Z]/g,
    ($, ofs) => (ofs ? "-" : "") + $.toLowerCase()
  );

export function createTaggedHash(tag: string, key: string, value: string) {
  return `${tag}-${hash(key, value)}`;
}

export function generateCSSRule(
  tag: string,
  key: string,
  value: string
): string {
  return `.${tag}{${kebabize(key)}: ${value};}`;
}

export const isObject = (o: unknown): o is Record<any, any> => o === Object(o);

export function merge(a: any, b: any) {
  const clone = structuredClone(a);

  const entries = Object.entries(b);

  for (let [key, value] of entries) {
    if (isObject(value) && isObject(a[key])) {
      clone[key] = merge(a[key] as any, value as any);
    } else {
      clone[key] = value;
    }
  }
  return clone;
}

export function isDefineStylesCall(path: NodePath<any>, state: StateManager) {
  if (!path.isCallExpression()) return false;

  const callee = path.node.callee;

  if (t.isIdentifier(callee)) {
    return state.isRemapped(callee.name) === "defineStyles";
  }

  if (t.isMemberExpression(callee) && t.isIdentifier(callee.property)) {
    return callee.property.name === "defineStyles";
  }

  return false;
}

export function isDefineVarCall(path: NodePath<any>, state: StateManager) {
  if (!path.isCallExpression()) return false;

  const callee = path.node.callee;

  if (t.isIdentifier(callee)) {
    return state.isRemapped(callee.name) === "defineVar";
  }

  if (t.isMemberExpression(callee) && t.isIdentifier(callee.property)) {
    return callee.property.name === "defineVar";
  }

  return false;
}



