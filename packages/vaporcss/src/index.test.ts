import { describe, it, expect } from "vitest";
import {
  defineGlobalStyles,
  defineKeyframes,
  defineStyles,
  defineTheme,
  defineVariant,
  defineVar,
  theme,
} from "./index";

describe("vaporcss runtime stubs", () => {
  it("throws when defineGlobalStyles is called at runtime", () => {
    expect(() => defineGlobalStyles({ body: { margin: 0 } })).toThrow(
      "defineGlobalStyles: Should not be called at runtime"
    );
  });

  it("throws when defineStyles is called at runtime", () => {
    expect(() => defineStyles({ root: { color: "red" } })).toThrow(
      "defineStyles: Should not be called at runtime"
    );
  });

  it("throws when defineKeyframes is called at runtime", () => {
    expect(() =>
      defineKeyframes({
        from: { opacity: 0 },
        to: { opacity: 1 },
      })
    ).toThrow("defineKeyframes: Should not be called at runtime");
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
        breakpoints: { sm: "(min-width: 640px)", md: "(min-width: 768px)" },
        containers: { cardSm: "(min-width: 320px)" },
        composition: {
          stack: {
            display: "flex",
            md: { gap: "1rem" },
          },
        },
        block: {
          card: {
            padding: "1rem",
            "@cardSm": { padding: "1.5rem" },
          },
        },
      })
    ).toThrow("defineTheme: Should not be called at runtime");
  });

  it("throws when defineVariant is called at runtime", () => {
    expect(() =>
      defineVariant({
        base: { borderRadius: "6px" },
        variants: {
          intent: {
            primary: { color: "white" },
          },
        },
        defaultVariants: {
          intent: "primary",
        },
      })
    ).toThrow("defineVariant: Should not be called at runtime");
  });

  it("exports theme as an empty object", () => {
    expect(theme).toEqual({});
  });
});
