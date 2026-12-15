import { describe, it, expect } from "vitest";
import { transform as babelTransform } from "@babel/core";
import VaporCSSPlugin, { VaporPluginOptions } from "../index";

export function transform(
  code: string,
  options: VaporPluginOptions = {},
  babelOptions: { filename?: string; root?: string } = {}
): {
  code: Record<any, string>;
  rules: Array<[string, string]>;
  options: VaporPluginOptions;
} {
  const res = babelTransform(code, {
    filename: babelOptions.filename ?? "test.js",
    root: babelOptions.root,
    plugins: [[VaporCSSPlugin, { ...options }], ["@babel/plugin-syntax-jsx"]],
  }) as any;

  return {
    code: res.code,
    ...res.metadata.vaporcss,
  };
}

describe("Babel Plugin", () => {
  describe("defineStyles", () => {
    it("should transform basic defineStyles call", () => {
      const res = transform(`
        import { defineStyles } from 'vaporcss'

        const styles = defineStyles({
            container: {
              backgroundColor: "red",
              color: "white"
            },
            button: {
              backgroundColor: "red"
            }
        })
    `);

      expect(res.code).to.not.equal(undefined);

      expect(res.code).toMatchInlineSnapshot(`
      "const styles = {
        container: "container vpr-43a5883 vpr-100c70e3",
        button: "button vpr-43a5883"
      };"
    `);

      expect(res.rules).to.have.length(2);
      expect(res.rules[0][0]).to.equal("vpr-43a5883");
      expect(res.rules[1][0]).to.equal("vpr-100c70e3");
      expect(res.rules[0][1]).to.equal(".vpr-43a5883{background-color:red;}");
      expect(res.rules[1][1]).to.equal(".vpr-100c70e3{color:white;}");
    });

    it("should transform basic defineStyles call from namespace import", () => {
      const res = transform(`
        import * as vapor from 'vaporcss'

        const styles = vapor.defineStyles({
            container: {
              backgroundColor: "red",
              color: "white"
            },
            button: {
              backgroundColor: "red"
            }
        })
    `);

      expect(res.code).to.not.equal(undefined);

      expect(res.code).toMatchInlineSnapshot(`
      "const styles = {
        container: "container vpr-43a5883 vpr-100c70e3",
        button: "button vpr-43a5883"
      };"
    `);

      expect(res.rules).to.have.length(2);
      expect(res.rules[0][0]).to.equal("vpr-43a5883");
      expect(res.rules[1][0]).to.equal("vpr-100c70e3");
      expect(res.rules[0][1]).to.equal(".vpr-43a5883{background-color:red;}");
      expect(res.rules[1][1]).to.equal(".vpr-100c70e3{color:white;}");
    });

    it("should transform basic defineStyles call from remapped named import", () => {
      const res = transform(`
        import { defineStyles as css } from 'vaporcss'

        const styles = css({
            container: {
              backgroundColor: "red",
              color: "white"
            },
            button: {
              backgroundColor: "red"
            }
        })
    `);

      expect(res.code).to.not.equal(undefined);

      expect(res.code).toMatchInlineSnapshot(`
      "const styles = {
        container: "container vpr-43a5883 vpr-100c70e3",
        button: "button vpr-43a5883"
      };"
    `);

      expect(res.rules).to.have.length(2);
      expect(res.rules[0][0]).to.equal("vpr-43a5883");
      expect(res.rules[1][0]).to.equal("vpr-100c70e3");
      expect(res.rules[0][1]).to.equal(".vpr-43a5883{background-color:red;}");
      expect(res.rules[1][1]).to.equal(".vpr-100c70e3{color:white;}");
    });

    it("should transform array of fallback values", () => {
      const res = transform(`
        import { defineStyles } from 'vaporcss'

        const styles = defineStyles({
            container: {
              textWrap: ["pretty", "balance"],
            },
        })
    `);

      expect(res.code).to.not.equal(undefined);

      expect(res.code).toMatchInlineSnapshot(`
      "const styles = {
        container: "container vpr-b6418af"
      };"
    `);

      expect(res.rules).to.have.length(1);
      expect(res.rules[0][0]).to.equal("vpr-b6418af");
      expect(res.rules[0][1]).to.equal(
        ".vpr-b6418af{text-wrap:balance;text-wrap:pretty;}"
      );
    });

    it("should support pseudo classes and elements without leaking sibling selectors", () => {
      const res = transform(`
        import { defineStyles } from 'vaporcss'

        const styles = defineStyles({
            container: {
              background: "red",
              ":hover": {
                background: "blue"
              },
              ":focus": {
                background: "green"
              },
            },
        })
    `);

      expect(res.rules).toHaveLength(3);
      expect(res.rules[0][1]).toBe(".vpr-629cc13{background:red;}");
      expect(res.rules[1][1]).toBe(`.${res.rules[1][0]}:hover{background:blue;}`);
      expect(res.rules[2][1]).toBe(`.${res.rules[2][0]}:focus{background:green;}`);
      expect(res.rules[1][0]).not.toBe(res.rules[2][0]);
    });

    it("should support nesting without hash collisions", () => {
      const res = transform(`
        import { defineStyles } from 'vaporcss'

        const styles = defineStyles({
            container: {
              background: "red",
              ":hover": {
                background: "blue"
              },
              "& div": {
                background: "blue"
              },
            },
        })
    `);

      expect(res.rules).toHaveLength(3);
      expect(res.rules[0][1]).toBe(".vpr-629cc13{background:red;}");
      expect(res.rules[1][1]).toBe(`.${res.rules[1][0]}:hover{background:blue;}`);
      expect(res.rules[2][1]).toBe(`.${res.rules[2][0]} div{background:blue;}`);
      expect(res.rules[1][0]).not.toBe(res.rules[2][0]);
    });

    it("should support @media and @supports at-rules", () => {
      const res = transform(`
        import { defineStyles } from 'vaporcss'

        const styles = defineStyles({
            container: {
              color: "black",
              "@media (min-width: 768px)": {
                color: "white",
                ":hover": {
                  color: "blue"
                }
              },
              "@supports (display: grid)": {
                display: "grid"
              }
            },
        })
    `);

      expect(res.rules).toHaveLength(4);
      expect(res.rules[0][1]).toBe(".vpr-24c5bb1{color:black;}");
      expect(res.rules[1][1]).toBe(
        `@media (min-width: 768px){.${res.rules[1][0]}{color:white;}}`
      );
      expect(res.rules[2][1]).toBe(
        `@media (min-width: 768px){.${res.rules[2][0]}:hover{color:blue;}}`
      );
      expect(res.rules[3][1]).toBe(
        `@supports (display: grid){.${res.rules[3][0]}{display:grid;}}`
      );
    });
  });

  describe("defineVar", () => {
    it("should transform basic defineVar call as value", () => {
      const res = transform(`
        import { defineVar, defineStyles } from 'vaporcss'

        const color = defineVar('red')

        const styles = defineStyles({
            container: {
              backgroundColor: color,
            },
        })
    `);

      expect(res.rules[0][1]).toBe(
        ".vpr-668e711{background-color:var(--vcp-c5c3301,red);}"
      );

      expect(res.code).toMatchInlineSnapshot(`
        "const styles = {
          container: "container vpr-668e711"
        };"
      `);
    });

    it("should transform basic defineVar call as key", () => {
      const res = transform(`
        import { defineVar, defineStyles } from 'vaporcss'

        const color = defineVar('red')

        const styles = defineStyles({
            container: {
              [color]: "blue",
            },
        })
    `);

      expect(res.rules[0][1]).toBe(".vpr-2ada8f8{--vcp-c5c3301:blue;}");

      expect(res.code).toMatchInlineSnapshot(`
        "const styles = {
          container: "container vpr-2ada8f8"
        };"
      `);
    });

    it("should transform other references to key string", () => {
      const res = transform(`
        import { defineVar } from 'vaporcss'

        const color = defineVar('red')

        color ? true : false
    `);

      expect(res.rules).toHaveLength(0);

      expect(res.code).toMatchInlineSnapshot(`""--vcp-c5c3301" ? true : false;"`);
    });

    it("should produce different hashes for files with matching parent directory and filename", () => {
      const code = `
        import { defineVar } from 'vaporcss'

        const color = defineVar('red')

        export default color
      `;

      const uiRes = transform(code, {}, {
        root: "/project",
        filename: "/project/src/ui/Button/styles.ts",
      });
      const adminRes = transform(code, {}, {
        root: "/project",
        filename: "/project/src/admin/Button/styles.ts",
      });

      expect(uiRes.code).not.toBe(adminRes.code);
    });

    it("should produce identical hashes for the same project-relative path across different roots", () => {
      const code = `
        import { defineVar } from 'vaporcss'

        const color = defineVar('red')

        export default color
      `;

      const resA = transform(code, {}, {
        root: "/workspace-a",
        filename: "/workspace-a/src/ui/Button/styles.ts",
      });
      const resB = transform(code, {}, {
        root: "/workspace-b",
        filename: "/workspace-b/src/ui/Button/styles.ts",
      });

      expect(resA.code).toBe(resB.code);
    });
  });

  describe("options", () => {
    it("should accept options", () => {
      const res = transform(
        `
      import { defineStyles } from 'vaporcss'
  
      const styles = defineStyles({
          container: {
            backgroundColor: "red",
            color: "white"
          },
          button: {
            backgroundColor: "red"
          }
      })
  `,
        { nesting: { enabled: true }, env: "development" }
      );

      expect(res.options.env).toBe("development");
      expect(res.options.nesting?.enabled).toBeTruthy();
    });
  });
});
