import { parseSync, traverse, type NodePath } from "@babel/core";
import type * as t from "@babel/types";
import { describe, it, expect } from "vitest";
import { AstStyleEvaluator } from "./ast-evaluator";

function getTargetObjectExpression(code: string): NodePath<t.ObjectExpression> {
  const ast = parseSync(code, { sourceType: "module" })!;
  let objPath: NodePath<t.ObjectExpression> | undefined;
  traverse(ast, {
    VariableDeclarator(path) {
      if (
        path.node.id.type === "Identifier" &&
        path.node.id.name === "s" &&
        path.get("init").isObjectExpression()
      ) {
        objPath = path.get("init") as NodePath<t.ObjectExpression>;
      }
    },
  });
  return objPath!;
}

describe("AstStyleEvaluator", () => {
  it("evaluates strings, numbers, arrays, and nested objects", () => {
    const evaluator = new AstStyleEvaluator();
    const objPath = getTargetObjectExpression(`const s = {
      box: {
        color: "red",
        zIndex: 10,
        "font-size": "16px",
        textWrap: ["pretty", "balance"],
        ":hover": {
          opacity: 0.8
        }
      }
    };`);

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

  it("evaluates local constants, expressions, computed keys, and spreads", () => {
    const evaluator = new AstStyleEvaluator();
    const objPath = getTargetObjectExpression(`
      const spacing = 8;
      const hoverKey = ":hover";
      const base = { color: "red", padding: \`\${spacing * 2}px\` };
      const fallbacks = ["pretty"];
      const s = {
        box: {
          ...base,
          margin: -spacing,
          zIndex: spacing + 2,
          textWrap: [...fallbacks, "balance"],
          [hoverKey]: {
            opacity: 0.8
          }
        }
      };
    `);

    expect(evaluator.evaluateObject(objPath)).toEqual({
      box: {
        color: "red",
        padding: "16px",
        margin: -8,
        zIndex: 10,
        textWrap: ["pretty", "balance"],
        ":hover": {
          opacity: 0.8,
        },
      },
    });
  });

  it("throws on unsupported expression types", () => {
    const evaluator = new AstStyleEvaluator();
    const objPath = getTargetObjectExpression(`const s = {
      box: {
        color: dynamicVar
      }
    };`);

    expect(() => evaluator.evaluateObject(objPath)).toThrow(
      'AstStyleEvaluator: unsupported expression type "Identifier" in defineStyles'
    );
  });
});
