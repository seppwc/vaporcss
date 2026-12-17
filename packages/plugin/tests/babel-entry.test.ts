import { createRequire } from "node:module";
import path from "node:path";
import { transformSync } from "@babel/core";
import { describe, it, expect } from "vitest";
import * as babelEntry from "../src/transforms/index";
import babelPlugin from "../src/transforms/index";

describe("@vaporcss/plugin/babel entry", () => {
  it("exports only default at runtime", () => {
    expect(Object.keys(babelEntry)).toEqual(["default"]);
  });

  it("transforms defineStyles and populates file.metadata.vaporcss via @babel/core", () => {
    const result = transformSync(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      {
        filename: "/src/box.tsx",
        plugins: [[babelPlugin, {}], "@babel/plugin-syntax-jsx"],
      }
    );

    const metadata = result?.metadata as {
      vaporcss?: { rules: Array<[string, string]> };
    };
    expect(result?.code).toContain("box vpr-c3a1782");
    expect(metadata.vaporcss?.rules).toEqual([
      ["vpr-c3a1782", ".vpr-c3a1782{color:red;}"],
    ]);
  });

  it("works when required from CJS dist/babel.cjs", () => {
    const require = createRequire(import.meta.url);
    const cjsPath = path.resolve(__dirname, "../dist/babel.cjs");
    const loaded = require(cjsPath) as unknown;

    const result = transformSync(
      `import { defineStyles } from "vaporcss";
       export const s = defineStyles({ box: { color: "red" } });`,
      {
        filename: "/src/box.js",
        plugins: [[loaded as string, {}]],
      }
    );

    expect(result?.code).toContain("box vpr-c3a1782");
  });
});
