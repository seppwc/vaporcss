import { describe, it, expect } from "vitest";
import { Stylesheet } from "../stylesheet/stylesheet";
import { StyleRule } from "../rules/style-rule";
import { ThemeCompiler } from "./theme-compiler";

describe("ThemeCompiler", () => {
  it("compiles variables into a @layer theme rule and exposes var() refs and raw variable names", () => {
    const compiler = new ThemeCompiler({ scopeKey: "theme.ts" });

    const result = compiler.compile({
      variables: {
        colors: { primary: "indigo", surface: "#fff" },
        space: { sm: "0.5rem" },
      },
    });

    const colors = result.themeObject.colors as Record<string, string>;
    const variables = result.themeObject.variables as {
      colors: Record<string, string>;
      space: Record<string, string>;
    };
    expect(colors.primary).toBe(`var(${variables.colors.primary})`);
    expect(colors.surface).toBe(`var(${variables.colors.surface})`);
    expect(variables.colors.primary).toMatch(/^--vth-/);
    expect(result.rules).toHaveLength(1);
    expect(result.rules[0]!.toCss()).toBe(
      `@layer theme{:where(:root){${variables.colors.primary}:indigo;${variables.colors.surface}:#fff;${variables.space.sm}:0.5rem;}}`
    );
  });

  it("compiles composition and block entries into scoped classes inside @layer", () => {
    const compiler = new ThemeCompiler();

    const result = compiler.compile({
      composition: {
        stack: {
          display: "flex",
          flexDirection: "column",
          "& > * + *": { marginTop: "1rem" },
          "@media (min-width: 768px)": { gap: "2rem" },
        },
      },
      block: {
        card: { padding: "1rem", borderRadius: "8px" },
      },
    });

    const composition = result.themeObject.composition as Record<string, string>;
    const block = result.themeObject.block as Record<string, string>;
    const stylesheet = new Stylesheet();
    stylesheet.addRules(result.rules);
    stylesheet.addRule(StyleRule.create({ property: "color", value: "red" }));

    expect(composition.stack).toMatch(/^stack vpr-/);
    expect(block.card).toMatch(/^card vpr-/);
    const lines = stylesheet.compile().split("\n");
    expect(lines[0]).toMatch(/^@layer composition\{\.vpr-[^{]+\{display:flex;flex-direction:column;\}\}$/);
    expect(lines[1]).toMatch(/^@layer composition\{\.vpr-[^>]+ > \* \+ \*\{margin-top:1rem;\}\}$/);
    expect(lines[2]).toMatch(/^@layer composition\{@media \(min-width: 768px\)\{\.vpr-[^{]+\{gap:2rem;\}\}\}$/);
    expect(lines[3]).toMatch(/^@layer block\{\.vpr-[^{]+\{padding:1rem;border-radius:8px;\}\}$/);
    expect(lines[4]).toBe(".vpr-c3a1782{color:red;}");
  });

  it("omits entry class names when includeClassNames is false", () => {
    const compiler = new ThemeCompiler({
      includeClassNames: false,
      classPrefix: "c-",
    });

    const result = compiler.compile({
      composition: { stack: { display: "flex" } },
      block: { card: { padding: "1rem" } },
    });

    const composition = result.themeObject.composition as Record<string, string>;
    const block = result.themeObject.block as Record<string, string>;
    expect(composition.stack).toMatch(/^c-[a-z0-9]+$/);
    expect(block.card).toMatch(/^c-[a-z0-9]+$/);
  });

  it("compiles keyframes into @keyframes rules and exposes animation names on themeObject.keyframes", () => {
    const compiler = new ThemeCompiler({ classPrefix: "app-" });

    const result = compiler.compile({
      keyframes: {
        fadeIn: {
          from: { opacity: 0 },
          to: { opacity: 1 },
        },
      },
    });

    const keyframes = result.themeObject.keyframes as Record<string, string>;
    expect(keyframes.fadeIn).toMatch(/^app-k-[0-9a-f]+$/);
    expect(result.rules).toHaveLength(1);
    expect(result.rules[0]!.toCss()).toBe(
      `@keyframes ${keyframes.fadeIn}{from{opacity:0;}to{opacity:1;}}`
    );
  });

  it("rejects reserved top-level variable group names", () => {
    const compiler = new ThemeCompiler();

    expect(() =>
      compiler.compile({
        variables: { composition: { primary: "red" } },
      })
    ).toThrow('top-level variable group "composition" conflicts with reserved theme property');
    expect(() =>
      compiler.compile({
        variables: { keyframes: { fadeIn: "1" } },
      })
    ).toThrow('top-level variable group "keyframes" conflicts with reserved theme property');
    expect(() =>
      compiler.compile({
        variables: { breakpoints: { sm: "640px" } },
      })
    ).toThrow('top-level variable group "breakpoints" conflicts with reserved theme property');
    expect(() =>
      compiler.compile({
        variables: { containers: { card: "320px" } },
      })
    ).toThrow('top-level variable group "containers" conflicts with reserved theme property');
  });

  it("compiles breakpoints and containers and resolves aliases inside composition and block layers", () => {
    const compiler = new ThemeCompiler();

    const result = compiler.compile({
      breakpoints: {
        md: "(min-width: 768px)",
      },
      containers: {
        cardSm: "(min-width: 320px)",
      },
      composition: {
        grid: {
          display: "grid",
          md: { gridTemplateColumns: "1fr 1fr" },
        },
      },
      block: {
        card: {
          padding: "1rem",
          "@cardSm": { padding: "1.5rem" },
        },
      },
    });

    const stylesheet = new Stylesheet();
    stylesheet.addRules(result.rules);
    const lines = stylesheet.compile().split("\n");

    expect(result.themeObject.breakpoints).toEqual({
      md: "@media (min-width: 768px)",
    });
    expect(result.themeObject.containers).toEqual({
      cardSm: "@container (min-width: 320px)",
    });
    expect(result.atRuleAliases).toEqual({
      md: "@media (min-width: 768px)",
      cardSm: "@container (min-width: 320px)",
    });
    expect(lines[0]).toMatch(
      /^@layer composition\{\.vpr-[^{]+\{display:grid;\}\}$/
    );
    expect(lines[1]).toMatch(
      /^@layer composition\{@media \(min-width: 768px\)\{\.vpr-[^{]+\{grid-template-columns:1fr 1fr;\}\}\}$/
    );
    expect(lines[2]).toMatch(
      /^@layer block\{\.vpr-[^{]+\{padding:1rem;\}\}$/
    );
    expect(lines[3]).toMatch(
      /^@layer block\{@container \(min-width: 320px\)\{\.vpr-[^{]+\{padding:1\.5rem;\}\}\}$/
    );
  });
});
