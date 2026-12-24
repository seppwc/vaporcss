import { describe, it, expect } from "vitest";
import { GlobalStyleCompiler } from "./global-style-compiler";

describe("GlobalStyleCompiler", () => {
  it("compiles :root custom properties and element reset selectors", () => {
    const compiler = new GlobalStyleCompiler();

    const { rules } = compiler.compile({
      ":root": {
        "--font-sans": "system-ui, sans-serif",
        "--myVar": "10px",
        colorScheme: "light dark",
      },
      "*, *::before, *::after": {
        boxSizing: "border-box",
      },
      body: {
        margin: 0,
        fontFamily: "var(--font-sans)",
        textWrap: ["pretty", "balance"],
      },
    });

    expect(rules.map((rule) => rule.toCss())).toEqual([
      "@layer global{:root{--font-sans:system-ui, sans-serif;--myVar:10px;color-scheme:light dark;}}",
      "@layer global{*, *::before, *::after{box-sizing:border-box;}}",
      "@layer global{body{margin:0;font-family:var(--font-sans);text-wrap:balance;text-wrap:pretty;}}",
    ]);
  });

  it("compiles nested selectors and nested at-rules inside selectors", () => {
    const compiler = new GlobalStyleCompiler();

    const { rules } = compiler.compile({
      a: {
        color: "inherit",
        ":hover": {
          textDecoration: "underline",
        },
        "&.active": {
          fontWeight: 700,
        },
        "@media (min-width: 768px)": {
          fontSize: "18px",
        },
      },
    });

    expect(rules.map((rule) => rule.toCss())).toEqual([
      "@layer global{a{color:inherit;}}",
      "@layer global{a:hover{text-decoration:underline;}}",
      "@layer global{a.active{font-weight:700;}}",
      "@layer global{@media (min-width: 768px){a{font-size:18px;}}}",
    ]);
  });

  it("compiles single and array @font-face declarations", () => {
    const compiler = new GlobalStyleCompiler();

    const { rules } = compiler.compile({
      "@font-face": [
        {
          fontFamily: "'Inter'",
          src: "url('/fonts/inter-400.woff2') format('woff2')",
          fontWeight: 400,
          fontDisplay: "swap",
        },
        {
          fontFamily: "'Inter'",
          src: "url('/fonts/inter-700.woff2') format('woff2')",
          fontWeight: 700,
        },
      ],
    });

    expect(rules.map((rule) => rule.toCss())).toEqual([
      "@font-face{font-family:'Inter';src:url('/fonts/inter-400.woff2') format('woff2');font-weight:400;font-display:swap;}",
      "@font-face{font-family:'Inter';src:url('/fonts/inter-700.woff2') format('woff2');font-weight:700;}",
    ]);
  });

  it("compiles top-level @media and @layer at-rules containing selectors and @font-face", () => {
    const compiler = new GlobalStyleCompiler();

    const { rules } = compiler.compile({
      "@layer base": {
        "@font-face": {
          fontFamily: "'Mono'",
          src: "url('/mono.woff2') format('woff2')",
        },
        body: {
          margin: 0,
        },
      },
      "@media (prefers-color-scheme: dark)": {
        ":root": {
          "--bg": "#111",
        },
      },
    });

    expect(rules.map((rule) => rule.toCss())).toEqual([
      "@layer base{@font-face{font-family:'Mono';src:url('/mono.woff2') format('woff2');}}",
      "@layer base{body{margin:0;}}",
      "@layer global{@media (prefers-color-scheme: dark){:root{--bg:#111;}}}",
    ]);
  });

  it("produces deterministic global rule hashes with custom classPrefix", () => {
    const compiler = new GlobalStyleCompiler({ classPrefix: "custom-" });

    const first = compiler.compile({ body: { margin: 0 } });
    const second = compiler.compile({ body: { margin: 0 } });

    expect(first.rules[0]?.hash).toMatch(/^custom-global-/);
    expect(first.rules[0]?.hash).toBe(second.rules[0]?.hash);
  });

  it("skips empty selector blocks and rejects invalid top-level entries", () => {
    const compiler = new GlobalStyleCompiler();

    const empty = compiler.compile({ body: {} });

    expect(empty.rules).toEqual([]);
    expect(() =>
      compiler.compile({ color: "red" } as never)
    ).toThrow('top-level entry "color" must be a style object');
    expect(() =>
      compiler.compile({ body: [{ margin: 0 }] } as never)
    ).toThrow('array value is only supported for at-rules, got "body"');
  });

  it("resolves breakpoint and container aliases at top-level and inside selectors", () => {
    const compiler = new GlobalStyleCompiler({
      atRuleAliases: {
        md: "@media (min-width: 768px)",
        cardSm: "@container (min-width: 320px)",
      },
    });

    const { rules } = compiler.compile({
      body: {
        fontSize: "16px",
        md: {
          fontSize: "18px",
        },
      },
      "@cardSm": {
        ".card": {
          padding: "1.5rem",
        },
      },
    });

    expect(rules.map((rule) => rule.toCss())).toEqual([
      "@layer global{body{font-size:16px;}}",
      "@layer global{@media (min-width: 768px){body{font-size:18px;}}}",
      "@layer global{@container (min-width: 320px){.card{padding:1.5rem;}}}",
    ]);
  });
});
