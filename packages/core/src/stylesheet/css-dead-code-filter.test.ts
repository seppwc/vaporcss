import { describe, it, expect } from "vitest";
import { StyleRule } from "../rules/style-rule";
import { CssDeadCodeFilter } from "./css-dead-code-filter";

describe("CssDeadCodeFilter", () => {
  it("keeps atomic rules whose class hash appears in bundle sources and drops unused ones", () => {
    const used = StyleRule.create({ property: "color", value: "red" });
    const unused = StyleRule.create({ property: "color", value: "blue" });
    const filter = CssDeadCodeFilter.fromSources([
      `const s = { box: "${used.hash}" };`,
    ]);

    const result = filter.filter([used, unused]);

    expect(result).toEqual([used]);
  });

  it("keeps nested theme block or composition rules when their base scoped class is used", () => {
    const base = StyleRule.fromTuple([
      "vpr-3f8a1b2",
      "@layer block{.vpr-3f8a1b2{padding:1rem;}}",
    ]);
    const hover = StyleRule.fromTuple([
      "vpr-3f8a1b2-9a0b1c2",
      "@layer block{.vpr-3f8a1b2:hover{padding:2rem;}}",
    ]);
    const filter = CssDeadCodeFilter.fromSources([`className="vpr-3f8a1b2"`]);

    const result = filter.filter([base, hover]);

    expect(result).toEqual([base, hover]);
  });

  it("always keeps global style rules even when not referenced in JS", () => {
    const globalRule = StyleRule.fromTuple([
      "vpr-global-abc123",
      "body{margin:0;}",
    ]);
    const unused = StyleRule.create({ property: "color", value: "blue" });
    const filter = CssDeadCodeFilter.fromSources(["console.log('app');"]);

    const result = filter.filter([globalRule, unused]);

    expect(result).toEqual([globalRule]);
  });

  it("keeps keyframe rules referenced by surviving CSS rules or JS sources", () => {
    const usedKeyframe = StyleRule.fromTuple([
      "vpr-k-111111",
      "@keyframes vpr-k-111111{from{opacity:0;}to{opacity:1;}}",
    ]);
    const unusedKeyframe = StyleRule.fromTuple([
      "vpr-k-222222",
      "@keyframes vpr-k-222222{from{opacity:1;}to{opacity:0;}}",
    ]);
    const animRule = StyleRule.create({
      property: "animationName",
      value: "vpr-k-111111",
    });
    const filter = CssDeadCodeFilter.fromSources([animRule.hash]);

    const result = filter.filter([usedKeyframe, unusedKeyframe, animRule]);

    expect(result).toEqual([usedKeyframe, animRule]);
  });

  it("keeps theme variable rules only when theme vars are referenced in sources or surviving CSS", () => {
    const themeRule = StyleRule.fromTuple([
      "vpr-theme-abcdef",
      "@layer theme{:where(:root){--vth-1234:indigo;}}",
    ]);
    const styleUsingTheme = StyleRule.create({
      property: "color",
      value: "var(--vth-1234)",
    });

    const withoutUsage = CssDeadCodeFilter.fromSources(["console.log('hi');"]);
    const withCssUsage = CssDeadCodeFilter.fromSources([styleUsingTheme.hash]);
    const withJsUsage = CssDeadCodeFilter.fromSources([
      `style={{ "--vth-1234": "red" }}`,
    ]);

    expect(withoutUsage.filter([themeRule, styleUsingTheme])).toEqual([]);
    expect(withCssUsage.filter([themeRule, styleUsingTheme])).toEqual([
      themeRule,
      styleUsingTheme,
    ]);
    expect(withJsUsage.filter([themeRule])).toEqual([themeRule]);
  });

  it("respects custom classPrefix and themeVarPrefix", () => {
    const custom = StyleRule.create({
      property: "color",
      value: "red",
      classPrefix: "app-",
    });
    const unused = StyleRule.create({
      property: "color",
      value: "blue",
      classPrefix: "app-",
    });
    const filter = CssDeadCodeFilter.fromSources([custom.hash], {
      classPrefix: "app-",
      themeVarPrefix: "thm-",
    });

    expect(filter.filter([custom, unused])).toEqual([custom]);
  });
});
