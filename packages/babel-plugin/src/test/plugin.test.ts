import { describe, it, expect } from "vitest";
import { transform as babelTransform } from "@babel/core";
import VaporCSSPlugin, { type VaporPluginOptions } from "../index";

function transform(
  code: string,
  options: VaporPluginOptions = {},
  babelOptions: { filename?: string; root?: string } = {}
): {
  code: string;
  rules: Array<[string, string]>;
  options: VaporPluginOptions;
} {
  const res = babelTransform(code, {
    filename: babelOptions.filename ?? "test.js",
    root: babelOptions.root,
    plugins: [[VaporCSSPlugin, { ...options }], ["@babel/plugin-syntax-jsx"]],
  });

  const metadata = (res?.metadata ?? {}) as {
    vaporcss?: {
      rules: Array<[string, string]>;
      options: VaporPluginOptions;
    };
  };

  return {
    code: res?.code ?? "",
    rules: metadata.vaporcss?.rules ?? [],
    options: metadata.vaporcss?.options ?? {},
  };
}

describe("Babel Plugin", () => {
  describe("defineStyles", () => {
    it.each([
      {
        label: "named import",
        importLine: `import { defineStyles } from 'vaporcss'`,
        callExpr: "defineStyles",
      },
      {
        label: "namespace import",
        importLine: `import * as vapor from 'vaporcss'`,
        callExpr: "vapor.defineStyles",
      },
      {
        label: "aliased named import",
        importLine: `import { defineStyles as css } from 'vaporcss'`,
        callExpr: "css",
      },
    ])(
      "transforms defineStyles via $label and removes the import",
      ({ importLine, callExpr }) => {
        const res = transform(`
          ${importLine}

          const styles = ${callExpr}({
            container: {
              backgroundColor: "red",
              color: "white"
            },
            button: {
              backgroundColor: "red"
            }
          })
        `);

        expect(res.code).toBe(
          [
            "const styles = {",
            '  container: "container vpr-43a5883 vpr-100c70e3",',
            '  button: "button vpr-43a5883"',
            "};",
          ].join("\n")
        );
        expect(res.rules).toEqual([
          ["vpr-43a5883", ".vpr-43a5883{background-color:red;}"],
          ["vpr-100c70e3", ".vpr-100c70e3{color:white;}"],
        ]);
      }
    );

    it("transforms an empty defineStyles object into an empty object", () => {
      const res = transform(`
        import { defineStyles } from 'vaporcss'
        const styles = defineStyles({})
      `);

      expect(res.code).toBe("const styles = {};");
      expect(res.rules).toEqual([]);
    });

    it("ignores defineStyles calls when vaporcss is not imported", () => {
      const res = transform(`
        const styles = defineStyles({
          container: { color: "red" }
        })
      `);

      expect(res.rules).toEqual([]);
      expect(res.code).toContain("defineStyles({");
    });

    it("does not transform unrelated namespace calls named defineStyles", () => {
      const res = transform(`
        import { defineStyles } from 'vaporcss'
        const other = { defineStyles: (x) => x }

        const untouched = other.defineStyles({ container: { color: "red" } })
        const styles = defineStyles({ box: { color: "blue" } })
      `);

      expect(res.rules).toEqual([["vpr-88f97a7", ".vpr-88f97a7{color:blue;}"]]);
      expect(res.code).toContain("other.defineStyles");
    });

    it("evaluates local constants, simple expressions, and object spreads inside defineStyles", () => {
      const res = transform(`
        import { defineStyles } from 'vaporcss'
        const primary = "red";
        const spacing = 8;
        const base = { color: primary };
        const styles = defineStyles({
          container: {
            ...base,
            padding: \`\${spacing * 2}px\`,
            zIndex: spacing + 2
          }
        })
      `);

      expect(res.rules).toEqual([
        ["vpr-c3a1782", ".vpr-c3a1782{color:red;}"],
        ["vpr-8fa37b7", ".vpr-8fa37b7{padding:16px;}"],
        ["vpr-41e159a", ".vpr-41e159a{z-index:10;}"],
      ]);
      expect(res.code).toBe(
        [
          'const primary = "red";',
          "const spacing = 8;",
          "const base = {",
          "  color: primary",
          "};",
          "const styles = {",
          '  container: "container vpr-c3a1782 vpr-8fa37b7 vpr-41e159a"',
          "};",
        ].join("\n")
      );
    });

    it("omits unhashed class name prefix by default when env is production", () => {
      const res = transform(
        `
          import { defineStyles } from 'vaporcss'
          const styles = defineStyles({
            container: { color: "red" }
          })
        `,
        { env: "production" }
      );

      expect(res.code).toBe(
        ["const styles = {", '  container: "vpr-c3a1782"', "};"].join("\n")
      );
      expect(res.rules).toEqual([["vpr-c3a1782", ".vpr-c3a1782{color:red;}"]]);
    });

    it.each([
      {
        label: "dynamic property value",
        code: `
          import { defineStyles } from 'vaporcss'
          const dynamicColor = getColor();
          const styles = defineStyles({
            container: { color: dynamicColor }
          })
        `,
        expectedMessage: 'unsupported expression type "Identifier"',
        expectedSnippet: "container: { color: dynamicColor }",
      },
      {
        label: "dynamic object spread",
        code: `
          import { defineStyles } from 'vaporcss'
          const base = "not-an-object";
          const styles = defineStyles({
            container: { ...base }
          })
        `,
        expectedMessage: 'unsupported spread expression "Identifier"',
        expectedSnippet: "container: { ...base }",
      },
      {
        label: "dynamic computed key",
        code: `
          import { defineStyles } from 'vaporcss'
          const dynKey = getKey();
          const styles = defineStyles({
            container: { [dynKey]: "red" }
          })
        `,
        expectedMessage: 'unsupported computed key "Identifier"',
        expectedSnippet: 'container: { [dynKey]: "red" }',
      },
      {
        label: "sparse array element",
        code: `
          import { defineStyles } from 'vaporcss'
          const styles = defineStyles({
            container: { textWrap: ["pretty", , "balance"] }
          })
        `,
        expectedMessage: 'unsupported expression type "EmptyElement"',
        expectedSnippet: 'container: { textWrap: ["pretty", , "balance"] }',
      },
    ])(
      "throws a code frame error on $label inside defineStyles",
      ({ code, expectedMessage, expectedSnippet }) => {
        expect(() => transform(code)).toThrow(SyntaxError);
        expect(() => transform(code)).toThrow(expectedMessage);
        expect(() => transform(code)).toThrow(expectedSnippet);
      }
    );
  });

  describe("defineVar", () => {
    it("replaces defineVar reference as a style value with var()", () => {
      const res = transform(`
        import { defineVar, defineStyles } from 'vaporcss'

        const color = defineVar('red')

        const styles = defineStyles({
          container: {
            backgroundColor: color,
          },
        })
      `);

      expect(res.rules).toEqual([
        [
          "vpr-668e711",
          ".vpr-668e711{background-color:var(--vcp-c5c3301,red);}",
        ],
      ]);
      expect(res.code).toBe(
        [
          "const styles = {",
          '  container: "container vpr-668e711"',
          "};",
        ].join("\n")
      );
    });

    it("replaces computed defineVar key with the custom property name", () => {
      const res = transform(`
        import { defineVar, defineStyles } from 'vaporcss'

        const color = defineVar('red')

        const styles = defineStyles({
          container: {
            [color]: "blue",
          },
        })
      `);

      expect(res.rules).toEqual([
        ["vpr-2ada8f8", ".vpr-2ada8f8{--vcp-c5c3301:blue;}"],
      ]);
      expect(res.code).toBe(
        [
          "const styles = {",
          '  container: "container vpr-2ada8f8"',
          "};",
        ].join("\n")
      );
    });

    it("replaces standalone defineVar references with the custom property name", () => {
      const res = transform(`
        import { defineVar } from 'vaporcss'

        const color = defineVar('red')

        color ? true : false
      `);

      expect(res.rules).toHaveLength(0);
      expect(res.code).toBe('"--vcp-c5c3301" ? true : false;');
    });

    it("produces different hashes for files with matching parent directory and filename", () => {
      const code = `
        import { defineVar } from 'vaporcss'

        const color = defineVar('red')

        export default color
      `;

      const uiRes = transform(
        code,
        {},
        {
          root: "/project",
          filename: "/project/src/ui/Button/styles.ts",
        }
      );
      const adminRes = transform(
        code,
        {},
        {
          root: "/project",
          filename: "/project/src/admin/Button/styles.ts",
        }
      );

      expect(uiRes.code).not.toBe(adminRes.code);
    });

    it("produces identical hashes for the same project-relative path across different roots", () => {
      const code = `
        import { defineVar } from 'vaporcss'

        const color = defineVar('red')

        export default color
      `;

      const resA = transform(
        code,
        {},
        {
          root: "/workspace-a",
          filename: "/workspace-a/src/ui/Button/styles.ts",
        }
      );
      const resB = transform(
        code,
        {},
        {
          root: "/workspace-b",
          filename: "/workspace-b/src/ui/Button/styles.ts",
        }
      );

      expect(resA.code).toBe(resB.code);
    });

    it("supports aliased defineVar imports and zero-fallback declarations", () => {
      const res = transform(`
        import { defineVar as createVar, defineStyles } from 'vaporcss'

        const token = createVar()

        const styles = defineStyles({
          container: { color: token },
        })
      `);

      expect(res.rules).toEqual([
        [
          expect.stringMatching(/^vpr-[a-z0-9]+$/),
          expect.stringMatching(/^\.vpr-[a-z0-9]+\{color:var\(--vcp-[a-z0-9]+\);\}$/),
        ],
      ]);
    });

    it("applies custom classPrefix, varPrefix, and includeClassNames options", () => {
      const res = transform(
        `
        import { defineVar, defineStyles } from 'vaporcss'

        const accent = defineVar('red')

        const styles = defineStyles({
          container: { color: accent },
        })
      `,
        {
          classPrefix: "app-",
          varPrefix: "theme-",
          includeClassNames: false,
        }
      );

      expect(res.rules).toEqual([
        [
          expect.stringMatching(/^app-[a-z0-9]+$/),
          expect.stringMatching(
            /^\.app-[a-z0-9]+\{color:var\(--theme-[a-z0-9]+,red\);\}$/
          ),
        ],
      ]);
      expect(res.code).toContain('container: "app-');
      expect(res.code).not.toContain('container: "container app-');
    });
  });
});
