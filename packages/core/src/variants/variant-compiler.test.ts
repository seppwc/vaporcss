import { describe, it, expect } from "vitest";
import { VariantCompiler } from "./variant-compiler";

describe("VariantCompiler", () => {
  it("compiles base, variants, and defaultVariants into deduplicated rules", () => {
    const compiler = new VariantCompiler();

    const result = compiler.compile({
      base: { borderRadius: "6px", color: "white" },
      variants: {
        intent: {
          primary: { background: "indigo", color: "white" },
          secondary: { background: "#e5e7eb", color: "#111827" },
        },
        size: {
          sm: { padding: "4px 8px" },
        },
      },
      defaultVariants: {
        intent: "primary",
      },
    });

    expect(result.base.split(" ")).toHaveLength(2);
    expect(result.variants.intent?.primary?.split(" ")).toHaveLength(2);
    expect(result.variants.intent?.secondary?.split(" ")).toHaveLength(2);
    expect(result.variants.size?.sm?.split(" ")).toHaveLength(1);
    expect(result.defaultVariants).toEqual({ intent: "primary" });
    expect(result.rules).toHaveLength(6);
  });

  it("compiles compoundVariants and normalizes boolean and array conditions", () => {
    const compiler = new VariantCompiler({ classPrefix: "app-" });

    const result = compiler.compile({
      variants: {
        intent: {
          primary: { color: "white" },
          secondary: { color: "black" },
        },
        disabled: {
          true: { opacity: 0.5 },
        },
      },
      compoundVariants: [
        {
          variants: { intent: ["primary", "secondary"], disabled: true },
          style: { cursor: "not-allowed" },
        },
      ],
      defaultVariants: {
        disabled: false,
      },
    });

    expect(result.compoundVariants).toHaveLength(1);
    expect(result.compoundVariants[0]?.variants).toEqual({
      intent: ["primary", "secondary"],
      disabled: "true",
    });
    expect(result.compoundVariants[0]?.className).toMatch(/^app-[0-9a-f]+$/);
    expect(result.defaultVariants).toEqual({ disabled: "false" });
  });

  it("handles empty config with no base, variants, or compoundVariants", () => {
    const compiler = new VariantCompiler();

    const result = compiler.compile({});

    expect(result).toEqual({
      base: "",
      variants: {},
      compoundVariants: [],
      defaultVariants: {},
      rules: [],
    });
  });

  it("compiles nested pseudo-classes and at-rules inside variant styles", () => {
    const compiler = new VariantCompiler();

    const result = compiler.compile({
      base: {
        ":hover": { opacity: 0.9 },
      },
      variants: {
        size: {
          md: {
            "@media (min-width: 768px)": { padding: "12px" },
          },
        },
      },
    });

    expect(result.rules.map((r) => r.toCss())).toEqual([
      expect.stringMatching(/^\.vpr-[0-9a-f]+:hover\{opacity:0\.9;\}$/),
      expect.stringMatching(
        /^@media \(min-width: 768px\)\{\.vpr-[0-9a-f]+\{padding:12px;\}\}$/
      ),
    ]);
  });
});
