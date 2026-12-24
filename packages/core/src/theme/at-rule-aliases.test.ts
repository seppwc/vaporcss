import { describe, it, expect } from "vitest";
import { buildAtRuleAliases, resolveAtRuleAlias } from "./at-rule-aliases";

describe("at-rule aliases", () => {
  it("normalizes breakpoints and containers into @media and @container rules", () => {
    const result = buildAtRuleAliases(
      {
        sm: "(min-width: 640px)",
        md: "@media (min-width: 768px)",
      },
      {
        cardSm: "(min-width: 320px)",
        sidebar: "@container sidebar (min-width: 400px)",
      }
    );

    expect(result).toEqual({
      breakpoints: {
        sm: "@media (min-width: 640px)",
        md: "@media (min-width: 768px)",
      },
      containers: {
        cardSm: "@container (min-width: 320px)",
        sidebar: "@container sidebar (min-width: 400px)",
      },
      aliases: {
        sm: "@media (min-width: 640px)",
        md: "@media (min-width: 768px)",
        cardSm: "@container (min-width: 320px)",
        sidebar: "@container sidebar (min-width: 400px)",
      },
    });
  });

  it("rejects duplicate alias names across breakpoints and containers", () => {
    expect(() =>
      buildAtRuleAliases(
        { sm: "(min-width: 640px)" },
        { sm: "(min-width: 320px)" }
      )
    ).toThrow(
      'ThemeCompiler: duplicate query alias "sm" in breakpoints and containers'
    );
  });

  it("rejects empty breakpoint or container values", () => {
    expect(() => buildAtRuleAliases({ sm: "   " })).toThrow(
      'ThemeCompiler: breakpoint "sm" must be a non-empty string'
    );
    expect(() => buildAtRuleAliases({}, { card: "" })).toThrow(
      'ThemeCompiler: container "card" must be a non-empty string'
    );
  });

  it("resolves direct and @-prefixed aliases while ignoring Object.prototype keys", () => {
    const aliases = {
      md: "@media (min-width: 768px)",
      cardSm: "@container (min-width: 320px)",
    };

    expect(resolveAtRuleAlias("md", aliases)).toBe("@media (min-width: 768px)");
    expect(resolveAtRuleAlias("@md", aliases)).toBe("@media (min-width: 768px)");
    expect(resolveAtRuleAlias("@cardSm", aliases)).toBe(
      "@container (min-width: 320px)"
    );
    expect(resolveAtRuleAlias("toString", aliases)).toBeUndefined();
    expect(resolveAtRuleAlias("@constructor", aliases)).toBeUndefined();
  });
});
