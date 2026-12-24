import { transform as babelTransform } from "@babel/core";
import { CssDeadCodeFilter, StyleRule } from "@vaporcss/core";
import { describe, expect, it } from "vitest";
import VaporCSSPlugin, { type VaporPluginOptions } from "./index";

describe("Babel Plugin - defineVariant", () => {
  it.each([
    {
      label: "named import",
      importLine: `import { defineVariant } from "vaporcss";`,
      callName: "defineVariant",
    },
    {
      label: "aliased import",
      importLine: `import { defineVariant as createVariant } from "vaporcss";`,
      callName: "createVariant",
    },
    {
      label: "namespace import",
      importLine: `import * as vapor from "vaporcss";`,
      callName: "vapor.defineVariant",
    },
  ])("compiles and executes $label", ({ importLine, callName }) => {
    const result = transform(`
      ${importLine}
      const button = ${callName}({
        base: { borderRadius: "6px" },
        variants: {
          intent: {
            primary: { color: "white" },
            secondary: { color: "black" },
          },
        },
        defaultVariants: {
          intent: "primary",
        },
      });
    `);

    const button = evaluateButton(result.code);

    expect(button()).toBe("vpr-9a851af vpr-100c70e3");
    expect(button({ intent: "secondary" })).toBe("vpr-9a851af vpr-24c5bb1");
    expect(result.rules).toEqual([
      ["vpr-9a851af", ".vpr-9a851af{border-radius:6px;}"],
      ["vpr-100c70e3", ".vpr-100c70e3{color:white;}"],
      ["vpr-24c5bb1", ".vpr-24c5bb1{color:black;}"],
    ]);
  });

  it("falls back to defaultVariants when an option is undefined", () => {
    const result = transform(`
      import { defineVariant } from "vaporcss";
      const button = defineVariant({
        base: { borderRadius: "6px" },
        variants: {
          intent: {
            primary: { color: "white" },
            secondary: { color: "black" },
          },
          size: {
            sm: { padding: "4px" },
            md: { padding: "8px" },
          },
        },
        defaultVariants: {
          intent: "primary",
          size: "md",
        },
      });
    `);

    const button = evaluateButton(result.code);

    expect(button({ intent: undefined, size: "sm" })).toBe(
      "vpr-9a851af vpr-100c70e3 vpr-7223f89"
    );
  });

  it("handles boolean variants and boolean defaultVariants", () => {
    const result = transform(`
      import { defineVariant } from "vaporcss";
      const button = defineVariant({
        variants: {
          disabled: {
            true: { opacity: 0.5 },
            false: { opacity: 1 },
          },
        },
        defaultVariants: {
          disabled: false,
        },
      });
    `);

    const button = evaluateButton(result.code);

    expect(button()).toBe("vpr-3c726f1");
    expect(button({ disabled: true })).toBe("vpr-1a64b62");
    expect(button({ disabled: false })).toBe("vpr-3c726f1");
  });

  it("applies compoundVariants for scalar, array, and boolean conditions", () => {
    const result = transform(`
      import { defineVariant } from "vaporcss";
      const button = defineVariant({
        base: { fontWeight: 600 },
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
          {
            variants: { intent: "primary", disabled: false },
            style: { cursor: "pointer" },
          },
        ],
        defaultVariants: {
          intent: "primary",
          disabled: false,
        },
      });
    `);

    const button = evaluateButton(result.code);

    expect(button()).toBe("vpr-1797b2d vpr-100c70e3 vpr-e515311");
    expect(button({ disabled: true })).toBe(
      "vpr-1797b2d vpr-100c70e3 vpr-1a64b62 vpr-9ea1dac"
    );
    expect(button({ intent: "secondary" })).toBe(
      "vpr-1797b2d vpr-24c5bb1"
    );
  });

  it("compiles base-only defineVariant to a minimal constant-returning function", () => {
    const result = transform(`
      import { defineVariant } from "vaporcss";
      const button = defineVariant({
        base: { color: "red" },
      });
    `);

    const button = evaluateButton(result.code);

    expect(button()).toBe("vpr-c3a1782");
    expect(result.rules).toEqual([
      ["vpr-c3a1782", ".vpr-c3a1782{color:red;}"],
    ]);
  });

  it("keeps all generated atomic classes visible to CssDeadCodeFilter", () => {
    const result = transform(`
      import { defineVariant } from "vaporcss";
      const button = defineVariant({
        base: { color: "red" },
        variants: {
          size: { sm: { padding: "4px" } },
        },
        compoundVariants: [
          { variants: { size: "sm" }, style: { margin: "2px" } },
        ],
      });
    `);

    const filter = CssDeadCodeFilter.fromSources([result.code]);
    const surviving = filter.filter(
      result.rules.map((tuple) => StyleRule.fromTuple(tuple))
    );

    expect(surviving).toHaveLength(3);
  });

  function transform(code: string, options: VaporPluginOptions = {}) {
    const res = babelTransform(code, {
      filename: "Button.tsx",
      plugins: [
        [VaporCSSPlugin, options],
        ["@babel/plugin-syntax-jsx"],
      ],
    });

    const metadata = (res?.metadata ?? {}) as {
      vaporcss?: {
        rules: Array<[string, string]>;
      };
    };

    return {
      code: res?.code ?? "",
      rules: metadata.vaporcss?.rules ?? [],
    };
  }

  function evaluateButton(
    code: string
  ): (options?: Record<string, unknown>) => string {
    const factory = new Function(`${code}; return button;`);
    return factory() as (options?: Record<string, unknown>) => string;
  }
});
