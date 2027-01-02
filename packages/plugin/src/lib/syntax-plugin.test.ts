import { transformSync } from "@babel/core";
import { describe, it, expect } from "vitest";
import { getSyntaxPlugin } from "./syntax-plugin";

describe("getSyntaxPlugin", () => {
  it.each([
    ["tokens.ts", "export const brand = <string>'red';"],
    ["tokens.tsx", "export const Brand = () => <b>{'red' as string}</b>;"],
    ["tokens.js", "export const Brand = () => <b>red</b>;"],
  ])(
    "parses %s without looking a plugin name up in the project",
    (filename, code) => {
      const plugin = getSyntaxPlugin(filename);

      const pluginTarget = Array.isArray(plugin) ? plugin[0] : plugin;
      expect(pluginTarget).not.toBeTypeOf("string");
      expect(
        transformSync(code, { filename, babelrc: false, plugins: [plugin] })
          ?.code
      ).toContain("red");
    }
  );
});
