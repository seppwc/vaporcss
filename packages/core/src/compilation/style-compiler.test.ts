import { describe, it, expect } from "vitest";
import { StyleCompiler } from "./style-compiler";

describe("StyleCompiler", () => {
  it("compiles style objects into classMap and deduplicated rules", () => {
    const compiler = new StyleCompiler();
    const styles = {
      container: {
        backgroundColor: "red",
        color: "white",
      },
      button: {
        backgroundColor: "red",
      },
    };

    const result = compiler.compile(styles);

    expect(result.classMap).toEqual({
      container: "container vpr-43a5883 vpr-100c70e3",
      button: "button vpr-43a5883",
    });
    expect(result.rules.map((r) => r.toTuple())).toEqual([
      ["vpr-43a5883", ".vpr-43a5883{background-color:red;}"],
      ["vpr-100c70e3", ".vpr-100c70e3{color:white;}"],
    ]);
  });

  it("compiles nested selectors and at-rules without leaking sibling selectors", () => {
    const compiler = new StyleCompiler();
    const styles = {
      container: {
        color: "black",
        "@media (min-width: 768px)": {
          color: "white",
          ":hover": { color: "blue" },
        },
        ":focus": { color: "green" },
      },
    };

    const result = compiler.compile(styles);

    expect(result.rules.map((r) => r.toCss())).toEqual([
      ".vpr-24c5bb1{color:black;}",
      expect.stringMatching(
        /^@media \(min-width: 768px\)\{\.vpr-[a-z0-9]+\{color:white;\}\}$/
      ),
      expect.stringMatching(
        /^@media \(min-width: 768px\)\{\.vpr-[a-z0-9]+:hover\{color:blue;\}\}$/
      ),
      expect.stringMatching(/^\.vpr-[a-z0-9]+:focus\{color:green;\}$/),
    ]);
  });

  it("omits original class names when includeClassNames is false", () => {
    const compiler = new StyleCompiler({ includeClassNames: false });

    const result = compiler.compile({
      box: { color: "red" },
    });

    expect(result.classMap).toEqual({
      box: "vpr-c3a1782",
    });
  });

  it("applies custom classPrefix to generated rules", () => {
    const compiler = new StyleCompiler({ classPrefix: "app-" });

    const result = compiler.compile({
      box: { color: "red" },
    });

    expect(result.classMap.box).toBe("box app-c3a1782");
    expect(result.rules[0]?.toCss()).toBe(".app-c3a1782{color:red;}");
  });

  it("resolves theme breakpoint and container query aliases including @-prefixed keys", () => {
    const compiler = new StyleCompiler({
      atRuleAliases: {
        md: "@media (min-width: 768px)",
        cardSm: "@container (min-width: 320px)",
      },
    });

    const result = compiler.compile({
      grid: {
        display: "grid",
        md: {
          gridTemplateColumns: "1fr 1fr",
          ":hover": { opacity: 0.9 },
        },
        "@cardSm": {
          padding: "1rem",
        },
      },
    });

    expect(result.rules.map((r) => r.toCss())).toEqual([
      expect.stringMatching(/^\.vpr-[a-z0-9]+\{display:grid;\}$/),
      expect.stringMatching(
        /^@media \(min-width: 768px\)\{\.vpr-[a-z0-9]+\{grid-template-columns:1fr 1fr;\}\}$/
      ),
      expect.stringMatching(
        /^@media \(min-width: 768px\)\{\.vpr-[a-z0-9]+:hover\{opacity:0\.9;\}\}$/
      ),
      expect.stringMatching(
        /^@container \(min-width: 320px\)\{\.vpr-[a-z0-9]+\{padding:1rem;\}\}$/
      ),
    ]);
  });
});
