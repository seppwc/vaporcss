import { describe, it, expect } from "vitest";
import { transform as babelTransform } from "@babel/core";
import VaporCSSPlugin, { VaporPluginOptions } from "../index";

export function transform(
  code: string,
  options: VaporPluginOptions = {}
): {
  code: Record<any, string>;
  rules: Array<[string, string]>;
  options: VaporPluginOptions;
} {
  const res = babelTransform(code, {
    filename: "test.js",
    plugins: [[VaporCSSPlugin, { ...options }], ["@babel/plugin-syntax-jsx"]],
  }) as any;

  return {
    code: res.code,
    ...res.metadata.vaporcss,
  };
}

describe("Babel Plugin", () => {
  describe("defineStyles", () => {

    it.only('should do a thing', ()=>{

      const res = transform(`
      import { jsx } from 'react/jsx-runtime';
      import { defineStyles } from "vaporcss";
      import "./vapor.css"

      const styles = defineStyles({
        container: {
          background: "red",
          color: "white",
        },
        button: {
          background: "indigo",
          color: "white",
        },
      });
      
      export function Playground() {
        return (
          <div className={styles.container}>
            <button className={styles.button}>click me</button>
          </div>
        );
      }

      `)

      console.log(res)

    })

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

    it("should transform basic defineStyles call from remapped named import import", () => {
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

    it("should support psedo classes and elements", () => {
      const res = transform(`
        import { defineStyles } from 'vaporcss'

        const styles = defineStyles({
            container: {
              background: "red",
              ":hover": {
                background: "blue"
              },
            },
          
        })
    `);

      expect(res.code).toMatchInlineSnapshot(`
      "const styles = {
        container: "container vpr-629cc13 vpr-a2a26b3"
      };"`);
      expect(res.rules).toHaveLength(2);
      expect(res.rules[0][0]).to.equal("vpr-629cc13");
      expect(res.rules[0][1]).to.equal(".vpr-629cc13{background:red;}");

      expect(res.rules[1][0]).to.equal("vpr-a2a26b3");
      expect(res.rules[1][1]).to.equal(".vpr-a2a26b3:hover{background:blue;}");
    });



    // THIS NEEDS TO BE PUT BEHIND A COMPLIER OPTION AS THE RESULT OUTPUT PERF IS NOT BRILLIANT, SHOULD PROMOTE NOT DEEPLY NESTING CLASSES
    it("should support nesting", () => {
      const res = transform(`
        import { defineStyles } from 'vaporcss'

        const styles = defineStyles({
            container: {
              background: "red",
              "& div": {
                background: "blue"
              },
            },
          
        })
    `);

      expect(res.code).toMatchInlineSnapshot(`
      "const styles = {
        container: "container vpr-629cc13 vpr-a2a26b3"
      };"`);
      expect(res.rules).toHaveLength(2);
      expect(res.rules[0][0]).to.equal("vpr-629cc13");
      expect(res.rules[0][1]).to.equal(".vpr-629cc13{background:red;}");

      expect(res.rules[1][0]).to.equal("vpr-a2a26b3");
      expect(res.rules[1][1]).to.equal(".vpr-a2a26b3 div{background:blue;}");
    });
  });

  describe.skip("defineVar", () => {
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
        ".vpr-88c0aa6{background-color:var(--vcp-e43df11,red);}"
      );

      expect(res.code).toMatchInlineSnapshot(`
        "const styles = {
          container: "container vpr-88c0aa6"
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

      expect(res.rules[0][1]).toBe(".vpr-75ccee{--vcp-e43df11:blue;}");

      expect(res.code).toMatchInlineSnapshot(`
        "const styles = {
          container: "container vpr-75ccee"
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

      expect(res.code).toMatchInlineSnapshot(`
        ""--vcp-e43df11" ? true : false;"
        `);
    });
  });

  describe.skip("options", () => {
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
