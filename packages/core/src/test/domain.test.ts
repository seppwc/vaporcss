import { describe, it, expect } from "vitest";
import {
  CssSelector,
  CssVariable,
  ScopeKey,
  StyleCompiler,
  StyleRule,
  Stylesheet,
  StylesheetCollector,
  VaporOptions,
} from "../index";

describe("StyleRule", () => {
  it("creates a hashed atomic CSS rule from property and value", () => {
    const input = { property: "backgroundColor", value: "red" };

    const rule = StyleRule.create(input);

    expect(rule.hash).toBe("vpr-43a5883");
    expect(rule.toCss()).toBe(".vpr-43a5883{background-color:red;}");
    expect(rule.toTuple()).toEqual([
      "vpr-43a5883",
      ".vpr-43a5883{background-color:red;}",
    ]);
  });

  it("renders array fallback values in CSS cascade precedence order", () => {
    const input = { property: "textWrap", value: ["pretty", "balance"] };

    const rule = StyleRule.create(input);

    expect(rule.hash).toBe("vpr-b6418af");
    expect(rule.toCss()).toBe(
      ".vpr-b6418af{text-wrap:balance;text-wrap:pretty;}"
    );
  });

  it("rejects empty property names", () => {
    expect(() => StyleRule.create({ property: "  ", value: "red" })).toThrow(
      "property name must not be empty"
    );
  });

  it("rejects empty fallback arrays", () => {
    expect(() =>
      StyleRule.create({ property: "color", value: [] })
    ).toThrow('fallback array for "color" must not be empty');
  });

  it("avoids hash collisions across selectors and at-rules", () => {
    const hoverRule = StyleRule.create({
      property: "background",
      value: "blue",
      selector: ":hover",
    });
    const descendantRule = StyleRule.create({
      property: "background",
      value: "blue",
      selector: " div",
    });
    const mediaRule = StyleRule.create({
      property: "background",
      value: "blue",
      selector: ":hover",
      atRules: ["@media (min-width: 768px)"],
    });

    expect(hoverRule.hash).not.toBe(descendantRule.hash);
    expect(hoverRule.hash).not.toBe(mediaRule.hash);
    expect(mediaRule.toCss()).toBe(
      `@media (min-width: 768px){.${mediaRule.hash}:hover{background:blue;}}`
    );
  });

  it("reconstructs selector and at-rule sort metadata from a serialized tuple", () => {
    const mediaHover = StyleRule.fromTuple([
      "vpr-mh",
      "@media (min-width: 768px){.vpr-mh:hover{color:cyan;}}",
    ]);
    const base = StyleRule.fromTuple(["vpr-b", ".vpr-b{color:black;}"]);

    expect(mediaHover.atRules).toEqual(["@media (min-width: 768px)"]);
    expect(mediaHover.selector).toBe(":hover");
    expect(StyleRule.compare(base, mediaHover)).toBeLessThan(0);
  });
});

describe("CssSelector", () => {
  it("nests pseudo-classes, leading &, and non-leading & selectors", () => {
    const root = CssSelector.root();

    const hover = root.nest(":hover");
    const descendant = root.nest("& div");
    const ancestor = root.nest("div &");

    expect(hover.formatForClass("vpr-1")).toBe(".vpr-1:hover");
    expect(descendant.formatForClass("vpr-1")).toBe(".vpr-1 div");
    expect(ancestor.formatForClass("vpr-1")).toBe("div .vpr-1");
  });
});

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
});

describe("Stylesheet", () => {
  it("deduplicates rules and sorts base, selector, pseudo-element, LVHA, and at-rules", () => {
    const stylesheet = new Stylesheet();
    const rules = [
      StyleRule.fromTuple([
        "vpr-media-hover",
        "@media (min-width: 768px){.vpr-media-hover:hover{color:cyan;}}",
      ]),
      StyleRule.fromTuple(["vpr-active", ".vpr-active:active{color:red;}"]),
      StyleRule.fromTuple([
        "vpr-supports",
        "@supports (display: grid){.vpr-supports{display:grid;}}",
      ]),
      StyleRule.fromTuple(["vpr-focus", ".vpr-focus:focus{color:green;}"]),
      StyleRule.fromTuple(["vpr-hover", ".vpr-hover:hover{color:blue;}"]),
      StyleRule.fromTuple(["vpr-hover", ".vpr-hover:hover{color:blue;}"]),
      StyleRule.fromTuple([
        "vpr-disabled",
        ".vpr-disabled:disabled{opacity:0.5;}",
      ]),
      StyleRule.fromTuple([
        "vpr-media-base",
        "@media (min-width: 768px){.vpr-media-base{color:white;}}",
      ]),
      StyleRule.fromTuple(["vpr-visited", ".vpr-visited:visited{color:purple;}"]),
      StyleRule.fromTuple(["vpr-link", ".vpr-link:link{color:navy;}"]),
      StyleRule.fromTuple(["vpr-child", ".vpr-child div{color:gray;}"]),
      StyleRule.fromTuple(["vpr-before", ".vpr-before::before{content:'';}"]),
      StyleRule.fromTuple(["vpr-base", ".vpr-base{color:black;}"]),
      StyleRule.fromTuple([
        "vpr-focus-visible",
        ".vpr-focus-visible:focus-visible{outline:2px solid;}",
      ]),
      StyleRule.fromTuple([
        "vpr-focus-within",
        ".vpr-focus-within:focus-within{border-color:blue;}",
      ]),
    ];

    stylesheet.addRules(rules);
    const css = stylesheet.compile();

    expect(css.split("\n")).toEqual([
      ".vpr-base{color:black;}",
      ".vpr-child div{color:gray;}",
      ".vpr-before::before{content:'';}",
      ".vpr-disabled:disabled{opacity:0.5;}",
      ".vpr-link:link{color:navy;}",
      ".vpr-visited:visited{color:purple;}",
      ".vpr-focus-within:focus-within{border-color:blue;}",
      ".vpr-hover:hover{color:blue;}",
      ".vpr-focus:focus{color:green;}",
      ".vpr-focus-visible:focus-visible{outline:2px solid;}",
      ".vpr-active:active{color:red;}",
      "@media (min-width: 768px){.vpr-media-base{color:white;}}",
      "@media (min-width: 768px){.vpr-media-hover:hover{color:cyan;}}",
      "@supports (display: grid){.vpr-supports{display:grid;}}",
    ]);
  });
});

describe("StylesheetCollector", () => {
  it("compiles deduplicated rules across multiple modules", () => {
    const collector = new StylesheetCollector();
    const ruleA = StyleRule.create({ property: "color", value: "red" });
    const ruleB = StyleRule.create({ property: "color", value: "blue" });

    collector.updateModule("a.ts", [ruleA]);
    collector.updateModule("b.ts", [ruleA, ruleB]);

    expect(collector.compile()).toBe(`${ruleA.toCss()}\n${ruleB.toCss()}`);
  });

  it("replaces previous rules when a module is updated", () => {
    const collector = new StylesheetCollector();
    const oldRule = StyleRule.create({ property: "color", value: "red" });
    const newRule = StyleRule.create({ property: "color", value: "green" });
    collector.updateModule("a.ts", [oldRule]);

    collector.updateModule("a.ts", [newRule]);

    expect(collector.compile()).toBe(newRule.toCss());
  });

  it("removes a module's rules when updated with an empty list", () => {
    const collector = new StylesheetCollector();
    const ruleA = StyleRule.create({ property: "color", value: "red" });
    const ruleB = StyleRule.create({ property: "color", value: "blue" });
    collector.updateModule("a.ts", [ruleA]);
    collector.updateModule("b.ts", [ruleB]);

    collector.updateModule("a.ts", []);

    expect(collector.compile()).toBe(ruleB.toCss());
  });

  it("clears all modules on reset", () => {
    const collector = new StylesheetCollector();
    collector.updateModule("a.ts", [
      StyleRule.create({ property: "color", value: "red" }),
    ]);

    collector.reset();

    expect(collector.compile()).toBe("");
  });
});

describe("VaporOptions", () => {
  it("applies explicit defaultEnv and overrides cleanly", () => {
    const overrides = {
      classPrefix: "app-",
      includeClassNames: false,
    };

    const options = VaporOptions.create(overrides, "staging");

    expect(options.toJSON()).toEqual({
      env: "staging",
      classPrefix: "app-",
      varPrefix: "vcp-",
      includeClassNames: false,
      fileName: "vapor.css",
    });
  });

  it("provides sensible defaults when no overrides are given", () => {
    const options = VaporOptions.create();

    expect(options.toJSON()).toEqual({
      env: "production",
      classPrefix: "vpr-",
      varPrefix: "vcp-",
      includeClassNames: true,
      fileName: "vapor.css",
    });
  });
});

describe("ScopeKey", () => {
  it("normalizes both POSIX and Windows file paths", () => {
    const posix = ScopeKey.fromFilename("/repo/src/Button.tsx");
    const win = ScopeKey.fromFilename("C:\\repo\\src\\Button.tsx");

    expect(posix?.value).toBe("src/Button.tsx");
    expect(win?.value).toBe("src/Button.tsx");
  });

  it("returns undefined for empty or missing filenames", () => {
    expect(ScopeKey.fromFilename(undefined)).toBeUndefined();
    expect(ScopeKey.fromFilename("")).toBeUndefined();
  });

  it("preserves single-segment filenames", () => {
    expect(ScopeKey.fromFilename("Button.tsx")?.value).toBe("Button.tsx");
  });
});
