import { describe, it, expect } from "vitest";
import { StyleRule } from "./style-rule";

describe("StyleRule", () => {
  it("writes a vendor-prefixed property with its leading dash", () => {
    const rule = StyleRule.create({
      property: "WebkitUserSelect",
      value: "none",
    });

    expect(rule.toCss()).toBe(`.${rule.hash}{-webkit-user-select:none;}`);
  });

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

  it("supports custom classPrefix", () => {
    const rule = StyleRule.create({
      property: "color",
      value: "red",
      classPrefix: "custom-",
    });

    expect(rule.hash.startsWith("custom-")).toBe(true);
    expect(rule.toCss()).toBe(`.${rule.hash}{color:red;}`);
  });

  it("sorts @layer rules before unlayered rules in theme -> composition -> block order", () => {
    const block = StyleRule.fromTuple([
      "vpr-card",
      "@layer block{.vpr-card{padding:1rem;}}",
    ]);
    const composition = StyleRule.fromTuple([
      "vpr-stack",
      "@layer composition{.vpr-stack{display:flex;}}",
    ]);
    const theme = StyleRule.fromTuple([
      "vpr-theme",
      "@layer theme{:where(:root){--vcp-1:red;}}",
    ]);
    const utility = StyleRule.create({ property: "color", value: "red" });

    const sorted = [utility, block, composition, theme].sort(StyleRule.compare);

    expect(sorted).toEqual([theme, composition, block, utility]);
  });
});
