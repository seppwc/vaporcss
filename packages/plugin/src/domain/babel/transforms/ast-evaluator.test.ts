import { parseSync, traverse, type NodePath } from "@babel/core";
import type * as t from "@babel/types";
import { describe, it, expect } from "vitest";
import {
  ModuleConstantResolver,
  type ModuleFileSystem,
} from "../../../lib/module-constant-resolver";
import { AstStyleEvaluator } from "./ast-evaluator";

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

  describe("cross-file module imports", () => {
    it("resolves named, aliased, default, and namespace imports from local TypeScript modules", () => {
      const evaluator = createEvaluatorWithFiles("/project/src/Button.tsx", {
        "/project/src/tokens.ts": `
          const internalRed = "crimson";
          export { internalRed as danger };
          export const colors = {
            primary: "indigo",
            neutral: { 100: "#f5f5f5" },
          } as const;
          export default { radius: "4px" };
        `,
      });
      const objPath = getTargetObjectExpression(`
        import defaults, { colors as palette, danger } from './tokens';
        import * as tokens from './tokens';
        const s = {
          box: {
            color: palette.primary,
            backgroundColor: palette.neutral[100],
            borderColor: danger,
            borderRadius: defaults.radius,
            outlineColor: tokens.colors.primary,
          }
        };
      `);

      const evaluated = evaluator.evaluateObject(objPath);

      expect(evaluated).toEqual({
        box: {
          color: "indigo",
          backgroundColor: "#f5f5f5",
          borderColor: "crimson",
          borderRadius: "4px",
          outlineColor: "indigo",
        },
      });
    });

    it("resolves imported constants inside expressions, spreads, arrays, and computed keys", () => {
      const evaluator = createEvaluatorWithFiles("/project/src/Card.ts", {
        "/project/src/tokens.ts": `
          export const spacing = 8;
          export const hoverKey = ":hover";
          export const fallbacks = ["pretty"];
          export const base = { color: "red", padding: \`\${spacing * 2}px\` };
        `,
      });
      const objPath = getTargetObjectExpression(`
        import { spacing, hoverKey, fallbacks, base } from './tokens';
        const s = {
          card: {
            ...base,
            margin: -spacing,
            zIndex: spacing + 2,
            textWrap: [...fallbacks, "balance"],
            [hoverKey]: {
              opacity: 0.8,
            },
          }
        };
      `);

      const evaluated = evaluator.evaluateObject(objPath);

      expect(evaluated).toEqual({
        card: {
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

    it("resolves barrel re-exports, index files, and JSON token files", () => {
      const evaluator = createEvaluatorWithFiles("/project/src/App.tsx", {
        "/project/src/tokens/index.ts": `
          export { colors } from './colors';
          export * from './spacing';
        `,
        "/project/src/tokens/colors.ts": `
          export const colors = { brand: "teal" };
        `,
        "/project/src/tokens/spacing.ts": `
          export const gap = "12px";
        `,
        "/project/src/palette.json": JSON.stringify({ accent: "gold" }),
      });
      const objPath = getTargetObjectExpression(`
        import { colors, gap } from './tokens';
        import palette from './palette.json';
        const s = {
          box: {
            color: colors.brand,
            gap,
            borderColor: palette.accent,
          }
        };
      `);

      const evaluated = evaluator.evaluateObject(objPath);

      expect(evaluated).toEqual({
        box: {
          color: "teal",
          gap: "12px",
          borderColor: "gold",
        },
      });
    });

    it("resolves static properties on imported objects even when sibling properties are dynamic", () => {
      const evaluator = createEvaluatorWithFiles("/project/src/Button.ts", {
        "/project/src/tokens.ts": `
          export const colors = {
            primary: "indigo",
            dynamic: computeColor(),
          };
        `,
      });
      const objPath = getTargetObjectExpression(`
        import { colors } from './tokens';
        const s = {
          box: { color: colors.primary }
        };
      `);

      const evaluated = evaluator.evaluateObject(objPath);

      expect(evaluated).toEqual({
        box: { color: "indigo" },
      });
    });

    it.each([
      {
        label: "dynamic imported constant",
        files: {
          "/project/src/tokens.ts": `export const color = getColor();`,
        },
        code: `
          import { color } from './tokens';
          const s = { box: { color } };
        `,
        expectedMessage:
          'AstStyleEvaluator: unsupported expression type "Identifier" in defineStyles',
      },
      {
        label: "missing local module",
        files: {},
        code: `
          import { color } from './missing';
          const s = { box: { color } };
        `,
        expectedMessage:
          'AstStyleEvaluator: unsupported expression type "Identifier" in defineStyles',
      },
      {
        label: "circular re-export",
        files: {
          "/project/src/a.ts": `export { color } from './b';`,
          "/project/src/b.ts": `export { color } from './a';`,
        },
        code: `
          import { color } from './a';
          const s = { box: { color } };
        `,
        expectedMessage:
          'AstStyleEvaluator: unsupported expression type "Identifier" in defineStyles',
      },
      {
        label: "non-relative package import",
        files: {},
        code: `
          import { color } from 'some-design-system';
          const s = { box: { color } };
        `,
        expectedMessage:
          'AstStyleEvaluator: unsupported expression type "Identifier" in defineStyles',
      },
    ])("throws on $label", ({ files, code, expectedMessage }) => {
      const evaluator = createEvaluatorWithFiles("/project/src/Button.ts", files);
      const objPath = getTargetObjectExpression(code);

      expect(() => evaluator.evaluateObject(objPath)).toThrow(expectedMessage);
    });
  });

  function getTargetObjectExpression(code: string): NodePath<t.ObjectExpression> {
    const ast = parseSync(code, {
      sourceType: "module",
      plugins: [["@babel/plugin-syntax-typescript", { isTSX: true }]],
    })!;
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

  function createEvaluatorWithFiles(
    filename: string,
    files: Record<string, string>
  ): AstStyleEvaluator {
    const fsFake: ModuleFileSystem = {
      exists: (filePath) => Object.prototype.hasOwnProperty.call(files, filePath),
      readFile: (filePath) => files[filePath] ?? "",
    };
    return new AstStyleEvaluator({
      filename,
      moduleResolver: new ModuleConstantResolver(fsFake),
    });
  }
});
