import { describe, it, expect } from "vitest";
import { transform as babelTransform } from "@babel/core";
import VaporCSSPlugin from "../index";


export function transform(code: string): {
  code: Record<any, string>;
  rules: Array<[string, string]>;
} {
  const res = babelTransform(code, {
    plugins: [[VaporCSSPlugin], ["@babel/plugin-syntax-jsx"]],
  }) as any;

  return {
    code: res.code,
    rules: res.metadata.vaporcss.rules,
  };
}

describe("Babel Plugin", () => {
  it("should transform basic defineStyles call", () => {
    const res = transform(`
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
    `)

    expect(res.rules).to.have.length(2);
    expect(res.rules[0][0]).to.equal("vpr-43a5883");
    expect(res.rules[1][0]).to.equal("vpr-100c70e3");
    expect(res.rules[0][1]).to.equal(".vpr-43a5883{background-color: red;}");
    expect(res.rules[1][1]).to.equal(".vpr-100c70e3{color: white;}");
  });
});
