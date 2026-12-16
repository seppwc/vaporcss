import { describe, it, expect } from "vitest";
import { StyleRule } from "../rules/style-rule";
import { Stylesheet } from "./stylesheet";

describe("Stylesheet", () => {
  it("returns empty string when compiled with no rules", () => {
    const stylesheet = new Stylesheet();

    expect(stylesheet.compile()).toBe("");
    expect(stylesheet.toTuples()).toEqual([]);
  });

  it("tracks rules by hash with hasRule and toTuples", () => {
    const stylesheet = new Stylesheet();
    const rule = StyleRule.create({ property: "color", value: "red" });

    stylesheet.addRule(rule);

    expect(stylesheet.hasRule(rule.hash)).toBe(true);
    expect(stylesheet.hasRule("vpr-missing")).toBe(false);
    expect(stylesheet.toTuples()).toEqual([rule.toTuple()]);
  });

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

  it("sorts global reset rules before atomic rules", () => {
    const stylesheet = new Stylesheet();
    const atomic = StyleRule.create({ property: "margin", value: "16px" });
    const globalNot = StyleRule.fromTuple([
      "vpr-global-not",
      "@layer global{*:not(dialog){margin:0;}}",
    ]);
    const globalMedia = StyleRule.fromTuple([
      "vpr-global-media",
      "@layer global{@media (prefers-reduced-motion: no-preference){html{interpolate-size:allow-keywords;}}}",
    ]);

    stylesheet.addRules([atomic, globalMedia, globalNot]);
    const css = stylesheet.compile();

    expect(css.split("\n")).toEqual([
      "@layer global{*:not(dialog){margin:0;}}",
      "@layer global{@media (prefers-reduced-motion: no-preference){html{interpolate-size:allow-keywords;}}}",
      atomic.toCss(),
    ]);
  });
});
