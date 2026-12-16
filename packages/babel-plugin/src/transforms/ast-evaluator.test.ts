import { parseSync, traverse, type NodePath } from "@babel/core";
import type * as t from "@babel/types";
import { describe, it, expect } from "vitest";
import { AstStyleEvaluator } from "./ast-evaluator";

function getFirstObjectExpression(code: string): NodePath<t.ObjectExpression> {
  const ast = parseSync(`const s = ${code};`, { sourceType: "module" })!;
  let objPath: NodePath<t.ObjectExpression> | undefined;
  traverse(ast, {
    ObjectExpression(path) {
      if (!objPath) {
        objPath = path;
      }
    },
  });
  return objPath!;
}

describe("AstStyleEvaluator", () => {
  it("evaluates strings, numbers, arrays, and nested objects", () => {
    const evaluator = new AstStyleEvaluator();
    const objPath = getFirstObjectExpression(`{
      box: {
        color: "red",
        zIndex: 10,
        "font-size": "16px",
        textWrap: ["pretty", "balance"],
        ":hover": {
          opacity: 0.8
        }
      }
    }`);

    expect(evaluator.evaluateObject(objPath)).toEqual({
      box: {
        color: "red",
        zIndex: 10,
        "font-size": "16px",
        textWrap: ["pretty", "balance"],
        ":hover": {
          opacity: 0.8,
        },
      },
    });
  });

  it("throws on unsupported expression types", () => {
    const evaluator = new AstStyleEvaluator();
    const objPath = getFirstObjectExpression(`{
      box: {
        color: dynamicVar
      }
    }`);

    expect(() => evaluator.evaluateObject(objPath)).toThrow(
      'AstStyleEvaluator: unsupported expression type "Identifier" in defineStyles'
    );
  });
});
