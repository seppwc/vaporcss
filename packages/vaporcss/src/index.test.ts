import { describe, it, expect } from "vitest";
import { defineStyles, defineTheme, defineVar, theme } from "./index";

describe("vaporcss runtime stubs", () => {
  it("throws when defineStyles is called at runtime", () => {
    expect(() => defineStyles({ root: { color: "red" } })).toThrow(
      "defineStyles: Should not be called at runtime"
    );
  });

  it("throws when defineVar is called at runtime", () => {
    expect(() => defineVar("red")).toThrow(
      "defineVar: Should not be called at runtime"
    );
    expect(() => defineVar(undefined)).toThrow(
      "defineVar: Should not be called at runtime"
    );
  });

  it("throws when defineTheme is called at runtime", () => {
    expect(() => defineTheme()).toThrow(
      "defineTheme: Should not be called at runtime"
    );
    expect(() =>
      defineTheme({
        variables: { colors: { primary: "indigo" } },
        composition: { stack: { display: "flex" } },
        block: { card: { padding: "1rem" } },
      })
    ).toThrow("defineTheme: Should not be called at runtime");
  });

  it("exports theme as an empty object", () => {
    expect(theme).toEqual({});
  });
});
