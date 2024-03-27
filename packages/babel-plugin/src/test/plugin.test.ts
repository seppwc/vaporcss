import { describe, it, expect } from "vitest";
import { transform as babelTransform } from "@babel/core";
import VaporCSSPlugin from "../plugin";
import evalCode from "eval";

export function transform(code: string): {
  styles: Record<any, string>;
  rules: Array<[string, string]>;
} {
  const res = babelTransform(code, {
    plugins: [[VaporCSSPlugin], ["@babel/plugin-syntax-jsx"]],
  }) as any;

  return {
    styles: evalCode(
      res.code.replace("const", "module.exports = "),
      "test",
      {}
    ) as Record<string, string>,
    rules: res.metadata.vaporcss.rules,
  };
}

describe("VaporCSS Plugin", () => {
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

    expect(res.styles).toHaveProperty("container");
    expect(res.styles).toHaveProperty("button");

    expect(res.styles["container"]).to.equal(
      "container vpr-43a5883 vpr-100c70e3"
    );
    expect(res.styles).toHaveProperty("button");
    expect(res.styles["button"]).to.equal("button vpr-43a5883");

    expect(res.rules).to.have.length(2);
    expect(res.rules[0][0]).to.equal("vpr-43a5883");
    expect(res.rules[1][0]).to.equal("vpr-100c70e3");
    expect(res.rules[0][1]).to.equal(".vpr-43a5883{background-color: red;}");
    expect(res.rules[1][1]).to.equal(".vpr-100c70e3{color: white;}");
  });
});
