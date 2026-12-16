import { describe, it, expect } from "vitest";
import { CssVariable } from "./css-variable";

describe("CssVariable", () => {
  it("formats property name and var() fallback expression", () => {
    const input = {
      name: "color",
      scopeKey: "test.js",
      fallbacks: ["red"],
    };

    const variable = CssVariable.create(input);

    expect(variable.toPropertyName()).toBe("--vcp-c5c3301");
    expect(variable.toVarExpression()).toBe("var(--vcp-c5c3301,red)");
  });

  it("omits trailing comma when no fallbacks are provided", () => {
    const input = { name: "color", fallbacks: [] };

    const variable = CssVariable.create(input);

    expect(variable.toVarExpression()).toBe("var(--vcp-a6212b0)");
  });

  it("joins multiple fallbacks with comma and space", () => {
    const variable = CssVariable.create({
      name: "font",
      fallbacks: ["Inter", "sans-serif"],
    });

    expect(variable.toVarExpression()).toBe(
      `var(${variable.toPropertyName()},Inter, sans-serif)`
    );
  });

  it("supports custom varPrefix", () => {
    const variable = CssVariable.create({
      name: "accent",
      fallbacks: ["blue"],
      varPrefix: "theme-",
    });

    expect(variable.toPropertyName().startsWith("--theme-")).toBe(true);
  });

  it("rejects empty variable names", () => {
    expect(() =>
      CssVariable.create({ name: "", fallbacks: ["red"] })
    ).toThrow("variable name must not be empty");
  });

  it("scopes variable hashes by scopeKey", () => {
    const varA = CssVariable.create({
      name: "accent",
      scopeKey: "src/a.ts",
      fallbacks: ["blue"],
    });
    const varB = CssVariable.create({
      name: "accent",
      scopeKey: "src/b.ts",
      fallbacks: ["blue"],
    });

    expect(varA.toPropertyName()).not.toBe(varB.toPropertyName());
  });
});
