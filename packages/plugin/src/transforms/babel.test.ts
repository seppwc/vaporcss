import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { transform as babelTransform } from "@babel/core";
import VaporCSSPlugin, { type VaporPluginOptions } from "./index";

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

    it("resolves statically analyzable constants imported from local token files", () => {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "vaporcss-tokens-"));
      try {
        fs.writeFileSync(
          path.join(tempDir, "tokens.ts"),
          `export const colors = { primary: "indigo" };\nexport const spacing = 8;\n`
        );

        const res = transform(
          `
            import { defineStyles } from 'vaporcss'
            import { colors, spacing } from './tokens'
            const styles = defineStyles({
              container: {
                color: colors.primary,
                padding: \`\${spacing * 2}px\`
              }
            })
          `,
          {},
          {
            root: tempDir,
            filename: path.join(tempDir, "Button.tsx"),
          }
        );

        expect(res.rules).toEqual([
          ["vpr-c23d982", ".vpr-c23d982{color:indigo;}"],
          ["vpr-8fa37b7", ".vpr-8fa37b7{padding:16px;}"],
        ]);
        expect(res.code).toContain(
          'container: "container vpr-c23d982 vpr-8fa37b7"'
        );
      } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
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
        expectedMessage:
          'AstStyleEvaluator: unsupported expression type "Identifier" in defineStyles',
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
        expectedMessage:
          'AstStyleEvaluator: unsupported spread expression "Identifier" in defineStyles',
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
        expectedMessage:
          'AstStyleEvaluator: unsupported computed key "Identifier" in defineStyles',
      },
      {
        label: "sparse array element",
        code: `
          import { defineStyles } from 'vaporcss'
          const styles = defineStyles({
            container: { textWrap: ["pretty", , "balance"] }
          })
        `,
        expectedMessage:
          'AstStyleEvaluator: unsupported expression type "EmptyElement" in defineStyles',
      },
    ])(
      "throws a code frame error on $label inside defineStyles",
      ({ code, expectedMessage }) => {
        expect(() => transform(code)).toThrow(SyntaxError);
        expect(() => transform(code)).toThrow(expectedMessage);
        expect(() => transform(code)).toThrow(/\^/);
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

    it.each([
      ["a template string", "`1px solid ${ink}`"],
      ["a concatenated string", '"1px solid " + ink'],
    ])("wraps a variable inside %s with var()", (_label, border) => {
      const res = transform(`
        import { defineVar, defineStyles } from 'vaporcss'

        const ink = defineVar('red')

        const styles = defineStyles({ box: { border: ${border} } })
      `);

      expect(res.rules.map(([, css]) => css)).toEqual([
        expect.stringMatching(
          /\{border:1px solid var\(--vcp-[a-z0-9]+,red\);\}$/
        ),
      ]);
    });

    it("keeps the custom property name in a template string used as a key", () => {
      const res = transform(`
        import { defineVar, defineStyles } from 'vaporcss'

        const ink = defineVar('red')

        const styles = defineStyles({ box: { [\`\${ink}\`]: "blue" } })
      `);

      expect(res.rules.map(([, css]) => css)).toEqual([
        expect.stringMatching(/\{--vcp-[a-z0-9]+:blue;\}$/),
      ]);
    });

    it("keeps a computed key whose value is a variable", () => {
      const res = transform(`
        import { defineVar, defineStyles } from 'vaporcss'

        const property = "color"
        const ink = defineVar('red')

        const styles = defineStyles({ box: { [property]: ink } })
      `);

      expect(res.rules.map(([, css]) => css)).toEqual([
        expect.stringMatching(/\{color:var\(--vcp-[a-z0-9]+,red\);\}$/),
      ]);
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

    it.each([
      ["an array", `["Inter", "sans-serif"]`, "Inter, sans-serif"],
      ["a local constant", "fonts", "Georgia, serif"],
    ])("keeps every fallback value of %s", (_label, fallback, expected) => {
      const res = transform(`
        import { defineVar, defineStyles } from 'vaporcss'

        const fonts = ["Georgia", "serif"]
        const font = defineVar(${fallback})

        const styles = defineStyles({ box: { fontFamily: font } })
      `);

      expect(res.rules.map(([, css]) => css)).toEqual([
        expect.stringMatching(
          new RegExp(`\\{font-family:var\\(--vcp-[a-z0-9]+,${expected}\\);\\}$`)
        ),
      ]);
    });

    it("keeps fallback values from another file, also when the variable is imported", () => {
      const root = fs.mkdtempSync(path.join(os.tmpdir(), "vaporcss-tokens-"));
      try {
        const variablesFile = path.join(root, "variables.js");
        const variablesSource = `
          import { defineStyles, defineVar } from 'vaporcss'
          import { brand, fonts } from './tokens'
          export const ink = defineVar(brand)
          export const font = defineVar([fonts.body, "serif"])
          export const styles = defineStyles({
            box: { color: ink, fontFamily: font }
          })
        `;
        fs.writeFileSync(
          path.join(root, "tokens.js"),
          `export const brand = "red"; export const fonts = { body: "Inter" };`
        );
        fs.writeFileSync(variablesFile, variablesSource);

        const definition = transform(
          variablesSource,
          {},
          { root, filename: variablesFile }
        );
        const importer = transform(
          `
            import { defineStyles } from 'vaporcss'
            import { ink, font } from './variables'
            export const styles = defineStyles({
              box: { color: ink, fontFamily: font }
            })
          `,
          {},
          { root, filename: path.join(root, "main.js") }
        );

        expect(definition.rules.map(([, css]) => css)).toEqual([
          expect.stringMatching(/\{color:var\(--vcp-[a-z0-9]+,red\);\}$/),
          expect.stringMatching(
            /\{font-family:var\(--vcp-[a-z0-9]+,Inter, serif\);\}$/
          ),
        ]);
        expect(importer.rules).toEqual(definition.rules);
      } finally {
        fs.rmSync(root, { recursive: true, force: true });
      }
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

    it.each([
      ["an exported declaration", "export const ink = defineVar('red')"],
      ["an export list", "const ink = defineVar('red'); export { ink }"],
    ])("keeps %s so that other files can import it", (_label, definition) => {
      const res = transform(
        `import { defineVar } from 'vaporcss'; ${definition}`
      );

      expect(res.code).toMatch(/const ink = "--vcp-[a-z0-9]+";/);
      expect(res.code).toMatch(/export (const ink|\{ ink \})/);
    });

    describe("imported from another file", () => {
      const variablesSource = `
        import { defineVar } from 'vaporcss'
        export const ink = defineVar('red')
        export const palette = { ink }
        export const border = \`1px solid \${ink}\`
        export default ink
      `;

      it.each([
        ["a named import", "import { ink } from './variables'", "ink"],
        ["an aliased import", "import { ink as c } from './variables'", "c"],
        ["a default import", "import c from './variables'", "c"],
        ["a namespace import", "import * as v from './variables'", "v.ink"],
        [
          "an object of variables",
          "import { palette } from './variables'",
          "palette.ink",
        ],
      ])("reads and sets a variable from %s", (_label, importLine, variable) => {
        const { rules, name } = transformWithVariables(`
          import { defineStyles } from 'vaporcss'
          ${importLine}
          export const styles = defineStyles({
            box: { color: ${variable}, [${variable}]: "blue" }
          })
        `);

        expect(rules.map(([, css]) => css)).toEqual([
          expect.stringContaining(`{color:var(${name},red);}`),
          expect.stringContaining(`{${name}:blue;}`),
        ]);
      });

      it("reads a variable inside an imported template string", () => {
        const { rules, name } = transformWithVariables(`
          import { defineStyles } from 'vaporcss'
          import { border } from './variables'
          export const styles = defineStyles({ box: { border } })
        `);

        expect(rules.map(([, css]) => css)).toEqual([
          expect.stringContaining(`{border:1px solid var(${name},red);}`),
        ]);
      });

      it("inlines the variable name outside macros and keeps the module imported", () => {
        const { code, name } = transformWithVariables(`
          import { defineStyles } from 'vaporcss'
          import { ink } from './variables'
          export const styles = defineStyles({ box: { color: ink } })
          export const inlineStyle = { [ink]: "blue" }
        `);

        expect(code).toContain(`"${name}": "blue"`);
        expect(code).toContain("import './variables'");
      });

      function transformWithVariables(code: string): {
        code: string;
        rules: Array<[string, string]>;
        name: string;
      } {
        const root = fs.mkdtempSync(path.join(os.tmpdir(), "vaporcss-vars-"));
        try {
          const variablesFile = path.join(root, "variables.js");
          fs.writeFileSync(variablesFile, variablesSource);
          const definition = transform(
            variablesSource,
            {},
            { root, filename: variablesFile }
          );
          const name = /const ink = "(--vcp-[a-z0-9]+)"/.exec(
            definition.code
          )![1]!;
          const res = transform(
            code,
            {},
            { root, filename: path.join(root, "main.js") }
          );
          return { code: res.code, rules: res.rules, name };
        } finally {
          fs.rmSync(root, { recursive: true, force: true });
        }
      }
    });

    describe("defineTheme imported from another file", () => {
      const themeSource = `
        import { defineTheme } from 'vaporcss'
        export const theme = defineTheme({
          variables: { color: { ink: "#123456" } },
          keyframes: { fade: { from: { opacity: 0 }, to: { opacity: 1 } } },
          block: { card: { padding: "4px" } }
        })
      `;

      it("reads and sets tokens with the names that the theme file defines", () => {
        const { rules, themeCode, themeRules } = transformWithTheme(`
          import { defineStyles } from 'vaporcss'
          import { theme } from './theme'
          export const styles = defineStyles({
            box: {
              color: theme.color.ink,
              [theme.variables.color.ink]: "blue",
              border: \`1px solid \${theme.color.ink}\`,
              animationName: theme.keyframes.fade
            }
          })
        `);

        const name = /--vth-[a-z0-9]+/.exec(themeCode)![0];
        const animation = /fade: "([^"]+)"/.exec(themeCode)![1];
        const css = rules.map(([, rule]) => rule).join("\n");
        expect(css).toContain(`{color:var(${name});}`);
        expect(css).toContain(`{${name}:blue;}`);
        expect(css).toContain(`{border:1px solid var(${name});}`);
        expect(css).toContain(`{animation-name:${animation};}`);
        expect(rules).toContainEqual(themeRules[0]);
      });

      it("rejects the class names of an imported theme as style values", () => {
        const code = `
          import { defineStyles } from 'vaporcss'
          import { theme } from './theme'
          export const styles = defineStyles({
            box: { color: theme.block.card }
          })
        `;

        expect(() => transformWithTheme(code)).toThrow(
          'unsupported expression type "MemberExpression" in defineStyles'
        );
      });

      function transformWithTheme(code: string): {
        rules: Array<[string, string]>;
        themeCode: string;
        themeRules: Array<[string, string]>;
      } {
        const root = fs.mkdtempSync(path.join(os.tmpdir(), "vaporcss-theme-"));
        try {
          const themeFile = path.join(root, "theme.js");
          fs.writeFileSync(themeFile, themeSource);
          const theme = transform(
            themeSource,
            {},
            { root, filename: themeFile }
          );
          const { rules } = transform(
            code,
            {},
            { root, filename: path.join(root, "main.js") }
          );
          return { rules, themeCode: theme.code, themeRules: theme.rules };
        } finally {
          fs.rmSync(root, { recursive: true, force: true });
        }
      }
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

  describe("defineTheme", () => {
    it.each([
      {
        label: "named import",
        importLine: `import { defineTheme } from 'vaporcss'`,
        callExpr: "defineTheme",
      },
      {
        label: "namespace import",
        importLine: `import * as vapor from 'vaporcss'`,
        callExpr: "vapor.defineTheme",
      },
      {
        label: "aliased named import",
        importLine: `import { defineTheme as createTheme } from 'vaporcss'`,
        callExpr: "createTheme",
      },
    ])(
      "transforms defineTheme via $label and removes the import",
      ({ importLine, callExpr }) => {
        const res = transform(`
          ${importLine}

          export const theme = ${callExpr}({
            variables: {
              colors: { primary: "indigo" },
            },
          })
        `);

        expect(res.code).toMatch(
          /^export const theme = \{\n\s+colors: \{\n\s+primary: "var\(--vth-[a-z0-9]+\)"\n\s+\},\n\s+variables: \{\n\s+colors: \{\n\s+primary: "--vth-[a-z0-9]+"\n\s+\}\n\s+\},\n\s+breakpoints: \{\},\n\s+containers: \{\},\n\s+composition: \{\},\n\s+block: \{\},\n\s+keyframes: \{\}\n\};$/
        );
        expect(res.rules).toEqual([
          [
            expect.stringMatching(/^vpr-theme-[a-z0-9]+$/),
            expect.stringMatching(
              /^@layer theme\{:where\(:root\)\{--vth-[a-z0-9]+:indigo;\}\}$/
            ),
          ],
        ]);
      }
    );

    it("compiles composition and block into @layer rules with nested selectors and at-rules", () => {
      const res = transform(`
        import { defineTheme } from 'vaporcss'

        const theme = defineTheme({
          composition: {
            stack: {
              display: "flex",
              flexDirection: "column",
              "& > * + *": { marginTop: "1rem" },
            },
          },
          block: {
            card: {
              padding: "1rem",
              "@media (min-width: 768px)": { padding: "2rem" },
            },
          },
        })
      `);

      expect(res.code).toMatch(/stack: "stack vpr-[a-z0-9]+"/);
      expect(res.code).toMatch(/card: "card vpr-[a-z0-9]+"/);
      expect(res.rules).toEqual([
        [
          expect.stringMatching(/^vpr-[a-z0-9]+$/),
          expect.stringMatching(
            /^@layer composition\{\.vpr-[a-z0-9]+\{display:flex;flex-direction:column;\}\}$/
          ),
        ],
        [
          expect.stringMatching(/^vpr-[a-z0-9]+-[a-z0-9]+$/),
          expect.stringMatching(
            /^@layer composition\{\.vpr-[a-z0-9]+ > \* \+ \*\{margin-top:1rem;\}\}$/
          ),
        ],
        [
          expect.stringMatching(/^vpr-[a-z0-9]+$/),
          expect.stringMatching(
            /^@layer block\{\.vpr-[a-z0-9]+\{padding:1rem;\}\}$/
          ),
        ],
        [
          expect.stringMatching(/^vpr-[a-z0-9]+-[a-z0-9]+$/),
          expect.stringMatching(
            /^@layer block\{@media \(min-width: 768px\)\{\.vpr-[a-z0-9]+\{padding:2rem;\}\}\}$/
          ),
        ],
      ]);
    });

    it("allows interpolating theme tokens and overriding theme variables inside defineStyles", () => {
      const res = transform(`
        import { defineTheme, defineStyles } from 'vaporcss'

        const theme = defineTheme({
          variables: {
            colors: { primary: "indigo" },
          },
        })

        const styles = defineStyles({
          box: {
            color: theme.colors.primary,
            [theme.variables.colors.primary]: "crimson",
          },
        })
      `);

      expect(res.rules).toHaveLength(3);
      expect(res.rules[0]![1]).toMatch(
        /^@layer theme\{:where\(:root\)\{--vth-[a-z0-9]+:indigo;\}\}$/
      );
      expect(res.rules[1]![1]).toMatch(
        /^\.vpr-[a-z0-9]+\{color:var\(--vth-[a-z0-9]+\);\}$/
      );
      expect(res.rules[2]![1]).toMatch(
        /^\.vpr-[a-z0-9]+\{--vth-[a-z0-9]+:crimson;\}$/
      );
    });

    it("ignores defineTheme calls when vaporcss is not imported", () => {
      const res = transform(`
        const theme = defineTheme({
          variables: { colors: { primary: "indigo" } },
        })
      `);

      expect(res.rules).toEqual([]);
      expect(res.code).toContain("defineTheme({");
    });

    it("applies classPrefix, varPrefix, themeVarPrefix, and includeClassNames options to defineTheme", () => {
      const res = transform(
        `
        import { defineTheme } from 'vaporcss'

        const theme = defineTheme({
          variables: { colors: { primary: "indigo" } },
          block: { card: { padding: "1rem" } },
        })
      `,
        {
          classPrefix: "app-",
          varPrefix: "ds-",
          themeVarPrefix: "th-",
          includeClassNames: false,
        }
      );

      expect(res.code).toContain('"var(--th-');
      expect(res.code).toContain('"--th-');
      expect(res.code).toMatch(/card: "app-[a-z0-9]+"/);
      expect(res.code).not.toContain('card: "card app-');
    });

    it("compiles keyframes on defineTheme and allows referencing them in defineStyles", () => {
      const res = transform(`
        import { defineTheme, defineStyles } from 'vaporcss'

        const theme = defineTheme({
          keyframes: {
            fadeIn: {
              from: { opacity: 0 },
              to: { opacity: 1 },
            },
          },
        })

        const styles = defineStyles({
          panel: {
            animationName: theme.keyframes.fadeIn,
            animationDuration: "200ms",
          },
        })
      `);

      expect(res.rules).toHaveLength(3);
      const keyframeRule = res.rules[0]!;
      expect(keyframeRule[0]).toMatch(/^vpr-k-[0-9a-f]+$/);
      expect(keyframeRule[1]).toBe(
        `@keyframes ${keyframeRule[0]}{from{opacity:0;}to{opacity:1;}}`
      );
      expect(res.code).toContain(`fadeIn: "${keyframeRule[0]}"`);
      expect(res.rules[1]![1]).toMatch(
        new RegExp(`^\\.vpr-[a-z0-9]+\\{animation-name:${keyframeRule[0]};\\}$`)
      );
    });

    it("resolves theme breakpoint and container aliases inside defineStyles, defineTheme layers, and defineGlobalStyles", () => {
      const res = transform(`
        import { defineTheme, defineStyles, defineGlobalStyles } from 'vaporcss'

        const uiTheme = defineTheme({
          breakpoints: {
            md: "(min-width: 768px)",
          },
          containers: {
            cardSm: "(min-width: 320px)",
          },
          composition: {
            grid: {
              display: "grid",
              md: { gridTemplateColumns: "1fr 1fr" },
            },
          },
        })

        defineGlobalStyles({
          body: {
            fontSize: "16px",
            md: { fontSize: "18px" },
          },
        })

        const styles = defineStyles({
          card: {
            padding: "1rem",
            "@cardSm": { padding: "1.5rem" },
            md: { padding: "2rem" },
          },
        })
      `);

      expect(res.code).toContain('md: "@media (min-width: 768px)"');
      expect(res.code).toContain('cardSm: "@container (min-width: 320px)"');
      const cssLines = res.rules.map(([, css]) => css);
      expect(cssLines).toContainEqual(
        expect.stringMatching(
          /^@layer composition\{@media \(min-width: 768px\)\{\.vpr-[a-z0-9]+\{grid-template-columns:1fr 1fr;\}\}\}$/
        )
      );
      expect(cssLines).toContain(
        "@layer global{@media (min-width: 768px){body{font-size:18px;}}}"
      );
      expect(cssLines).toContainEqual(
        expect.stringMatching(
          /^@container \(min-width: 320px\)\{\.vpr-[a-z0-9]+\{padding:1\.5rem;\}\}$/
        )
      );
      expect(cssLines).toContainEqual(
        expect.stringMatching(
          /^@media \(min-width: 768px\)\{\.vpr-[a-z0-9]+\{padding:2rem;\}\}$/
        )
      );
    });

    it("resolves breakpoint and container aliases from an imported local theme module", () => {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "vaporcss-theme-"));
      try {
        const themeFile = path.join(tempDir, "theme.ts");
        const indexFile = path.join(tempDir, "design.ts");
        const buttonFile = path.join(tempDir, "Button.tsx");

        fs.writeFileSync(
          themeFile,
          `import { defineTheme } from "vaporcss";
          export const uiTheme = defineTheme({
            breakpoints: {
              sm: "(min-width: 640px)",
              lg: "(min-width: 1024px)",
            },
            containers: {
              panel: "(min-width: 400px)",
            },
          });`
        );
        fs.writeFileSync(indexFile, `export { uiTheme } from "./theme";`);

        const res = transform(
          `
            import { defineStyles } from 'vaporcss'
            import { uiTheme } from './design'

            export const styles = defineStyles({
              box: {
                display: "grid",
                sm: { gridTemplateColumns: "1fr 1fr" },
                lg: { gridTemplateColumns: "repeat(3, 1fr)" },
                panel: { padding: "1rem" },
              },
            })
          `,
          {},
          { filename: buttonFile, root: tempDir }
        );

        const cssLines = res.rules.map(([, css]) => css);
        expect(cssLines).toContainEqual(
          expect.stringMatching(
            /^@media \(min-width: 640px\)\{\.vpr-[a-z0-9]+\{grid-template-columns:1fr 1fr;\}\}$/
          )
        );
        expect(cssLines).toContainEqual(
          expect.stringMatching(
            /^@media \(min-width: 1024px\)\{\.vpr-[a-z0-9]+\{grid-template-columns:repeat\(3, 1fr\);\}\}$/
          )
        );
        expect(cssLines).toContainEqual(
          expect.stringMatching(
            /^@container \(min-width: 400px\)\{\.vpr-[a-z0-9]+\{padding:1rem;\}\}$/
          )
        );
      } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    });
  });

  describe("defineKeyframes", () => {
    it.each([
      {
        label: "named import",
        importLine: `import { defineKeyframes } from 'vaporcss'`,
        callExpr: "defineKeyframes",
      },
      {
        label: "namespace import",
        importLine: `import * as vapor from 'vaporcss'`,
        callExpr: "vapor.defineKeyframes",
      },
      {
        label: "aliased named import",
        importLine: `import { defineKeyframes as kf } from 'vaporcss'`,
        callExpr: "kf",
      },
    ])(
      "transforms defineKeyframes via $label and removes the import",
      ({ importLine, callExpr }) => {
        const res = transform(`
          ${importLine}

          const fadeIn = ${callExpr}({
            from: { opacity: 0 },
            to: { opacity: 1 }
          })
        `);

        expect(res.rules).toHaveLength(1);
        const [hashName, css] = res.rules[0]!;
        expect(hashName).toMatch(/^vpr-k-[0-9a-f]+$/);
        expect(css).toBe(
          `@keyframes ${hashName}{from{opacity:0;}to{opacity:1;}}`
        );
        expect(res.code).toBe(`const fadeIn = "${hashName}";`);
      }
    );

    it("transforms an empty defineKeyframes object into an empty string with no rules", () => {
      const res = transform(`
        import { defineKeyframes } from 'vaporcss'
        const empty = defineKeyframes({})
      `);

      expect(res.code).toBe('const empty = "";');
      expect(res.rules).toEqual([]);
    });

    it("ignores defineKeyframes calls when vaporcss is not imported", () => {
      const res = transform(`
        const fadeIn = defineKeyframes({
          from: { opacity: 0 },
          to: { opacity: 1 }
        })
      `);

      expect(res.rules).toEqual([]);
      expect(res.code).toContain("defineKeyframes({");
    });

    it("supports defineKeyframes referenced by and inlined inside defineStyles", () => {
      const res = transform(`
        import { defineKeyframes, defineStyles } from 'vaporcss'

        const fadeIn = defineKeyframes({
          from: { opacity: 0 },
          to: { opacity: 1 }
        })

        const styles = defineStyles({
          panel: {
            animationName: fadeIn,
            animationDuration: "300ms"
          },
          badge: {
            animationName: defineKeyframes({
              "0%": { transform: "scale(0.9)" },
              "100%": { transform: "scale(1)" }
            })
          }
        })
      `);

      expect(res.rules).toHaveLength(5);
      const keyframeRules = res.rules.filter(([ruleHash]) =>
        ruleHash.startsWith("vpr-k-")
      );
      expect(keyframeRules).toHaveLength(2);
      expect(res.code).toContain(`const fadeIn = "${keyframeRules[0]![0]}";`);
      expect(
        res.rules.some(
          ([, css]) =>
            css.includes(`animation-name:${keyframeRules[0]![0]};`)
        )
      ).toBe(true);
      expect(
        res.rules.some(
          ([, css]) =>
            css.includes(`animation-name:${keyframeRules[1]![0]};`)
        )
      ).toBe(true);
    });

    it("evaluates local constants, spreads, and defineVar inside defineKeyframes", () => {
      const res = transform(`
        import { defineKeyframes, defineVar } from 'vaporcss'

        const startColor = defineVar("red");
        const baseTo = { opacity: 1 };

        const pulse = defineKeyframes({
          from: { opacity: 0, color: startColor },
          to: { ...baseTo, color: "blue" }
        })
      `);

      expect(res.rules).toHaveLength(1);
      const [hashName, css] = res.rules[0]!;
      expect(css).toMatch(
        new RegExp(
          `^@keyframes ${hashName}\\{from\\{opacity:0;color:var\\(--vcp-[a-z0-9]+,red\\);\\}to\\{opacity:1;color:blue;\\}\\}$`
        )
      );
    });

    it("applies custom classPrefix to defineKeyframes", () => {
      const res = transform(
        `
        import { defineKeyframes } from 'vaporcss'

        const fadeIn = defineKeyframes({
          from: { opacity: 0 },
          to: { opacity: 1 }
        })
      `,
        { classPrefix: "app-" }
      );

      expect(res.rules).toHaveLength(1);
      expect(res.rules[0]![0]).toMatch(/^app-k-[0-9a-f]+$/);
      expect(res.code).toBe(`const fadeIn = "${res.rules[0]![0]}";`);
    });
  });

  describe("defineGlobalStyles", () => {
    it.each([
      {
        label: "named import",
        importLine: `import { defineGlobalStyles } from 'vaporcss'`,
        callExpr: "defineGlobalStyles",
      },
      {
        label: "namespace import",
        importLine: `import * as vapor from 'vaporcss'`,
        callExpr: "vapor.defineGlobalStyles",
      },
      {
        label: "aliased named import",
        importLine: `import { defineGlobalStyles as globalCss } from 'vaporcss'`,
        callExpr: "globalCss",
      },
    ])(
      "emits unscoped global rules via $label and removes the call and import",
      ({ importLine, callExpr }) => {
        const res = transform(`
          ${importLine}

          ${callExpr}({
            ":root": {
              "--font-sans": "system-ui, sans-serif",
              colorScheme: "light dark"
            },
            "html, body": {
              margin: 0,
              fontFamily: "var(--font-sans)"
            },
            "@font-face": {
              fontFamily: "'Inter'",
              src: "url('/fonts/inter.woff2') format('woff2')",
              fontDisplay: "swap"
            }
          })

          export const ready = true;
        `);

        expect(res.code).toBe("export const ready = true;");
        expect(res.rules.map(([, css]) => css)).toEqual([
          "@layer global{:root{--font-sans:system-ui, sans-serif;color-scheme:light dark;}}",
          "@layer global{html, body{margin:0;font-family:var(--font-sans);}}",
          "@font-face{font-family:'Inter';src:url('/fonts/inter.woff2') format('woff2');font-display:swap;}",
        ]);
      }
    );

    it("compiles multiple @font-face declarations and nested selectors/at-rules", () => {
      const res = transform(`
        import { defineGlobalStyles } from 'vaporcss'

        defineGlobalStyles({
          "@font-face": [
            {
              fontFamily: "'Inter'",
              src: "url('/fonts/inter-400.woff2') format('woff2')",
              fontWeight: 400
            },
            {
              fontFamily: "'Inter'",
              src: "url('/fonts/inter-700.woff2') format('woff2')",
              fontWeight: 700
            }
          ],
          a: {
            color: "inherit",
            ":hover": {
              textDecoration: "underline"
            }
          },
          "@media (prefers-color-scheme: dark)": {
            body: {
              backgroundColor: "#111"
            }
          }
        })
      `);

      expect(res.code).toBe("");
      expect(res.rules.map(([, css]) => css)).toEqual([
        "@font-face{font-family:'Inter';src:url('/fonts/inter-400.woff2') format('woff2');font-weight:400;}",
        "@font-face{font-family:'Inter';src:url('/fonts/inter-700.woff2') format('woff2');font-weight:700;}",
        "@layer global{a{color:inherit;}}",
        "@layer global{a:hover{text-decoration:underline;}}",
        "@layer global{@media (prefers-color-scheme: dark){body{background-color:#111;}}}",
      ]);
    });

    it("resolves defineVar and defineTheme references inside defineGlobalStyles", () => {
      const res = transform(`
        import { defineGlobalStyles, defineTheme, defineVar } from 'vaporcss'

        const textColor = defineVar("#222");
        const tokens = defineTheme({
          variables: { colors: { bg: "#fff" } }
        });

        defineGlobalStyles({
          ":root": {
            [textColor]: "#111"
          },
          body: {
            color: textColor,
            backgroundColor: tokens.colors.bg
          }
        });
      `);

      expect(res.rules.map(([, css]) => css)).toEqual([
        expect.stringMatching(
          /^@layer theme\{:where\(:root\)\{--vth-[a-z0-9]+:#fff;\}\}$/
        ),
        expect.stringMatching(/^@layer global\{:root\{--vcp-[a-z0-9]+:#111;\}\}$/),
        expect.stringMatching(
          /^@layer global\{body\{color:var\(--vcp-[a-z0-9]+,#222\);background-color:var\(--vth-[a-z0-9]+\);\}\}$/
        ),
      ]);
    });

    it("ignores defineGlobalStyles calls when vaporcss is not imported", () => {
      const res = transform(`
        defineGlobalStyles({
          body: { margin: 0 }
        });
      `);

      expect(res.rules).toEqual([]);
      expect(res.code).toContain("defineGlobalStyles({");
    });

    it("applies custom classPrefix to global rule hashes", () => {
      const res = transform(
        `
        import { defineGlobalStyles } from 'vaporcss'
        defineGlobalStyles({ body: { margin: 0 } })
      `,
        { classPrefix: "app-" }
      );

      expect(res.rules[0]?.[0]).toMatch(/^app-global-/);
      expect(res.rules[0]?.[1]).toBe("@layer global{body{margin:0;}}");
    });
  });
});
