import { describe, it, expect } from "vitest";
import { CssSelector } from "./css-selector";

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

  it("formats root selector as plain class selector", () => {
    expect(CssSelector.root().formatForClass("vpr-1")).toBe(".vpr-1");
  });

  it("chains nested selectors with leading &", () => {
    const nested = CssSelector.root().nest(":hover").nest("& > span");

    expect(nested.formatForClass("vpr-1")).toBe(".vpr-1:hover > span");
  });
});
