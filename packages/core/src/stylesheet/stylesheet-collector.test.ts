import { describe, it, expect } from "vitest";
import { StyleRule } from "../rules/style-rule";
import { StylesheetCollector } from "./stylesheet-collector";

describe("StylesheetCollector", () => {
  it("compiles deduplicated rules across multiple modules", () => {
    const collector = new StylesheetCollector();
    const ruleA = StyleRule.create({ property: "color", value: "red" });
    const ruleB = StyleRule.create({ property: "color", value: "blue" });

    collector.updateModule("a.ts", [ruleA]);
    collector.updateModule("b.ts", [ruleA, ruleB]);

    expect(collector.compile()).toBe(`${ruleA.toCss()}\n${ruleB.toCss()}`);
  });

  it("orders rules by module id, whichever module was added first", () => {
    const red = StyleRule.create({ property: "color", value: "red" });
    const blue = StyleRule.create({ property: "color", value: "blue" });
    const collector = new StylesheetCollector();

    collector.updateModule("b.ts", [red]);
    collector.updateModule("a.ts", [blue]);

    expect(collector.compile()).toBe(`${blue.toCss()}\n${red.toCss()}`);
  });

  it("replaces previous rules when a module is updated", () => {
    const collector = new StylesheetCollector();
    const oldRule = StyleRule.create({ property: "color", value: "red" });
    const newRule = StyleRule.create({ property: "color", value: "green" });
    collector.updateModule("a.ts", [oldRule]);

    collector.updateModule("a.ts", [newRule]);

    expect(collector.compile()).toBe(newRule.toCss());
  });

  it("removes a module's rules when updated with an empty list or removed", () => {
    const collector = new StylesheetCollector();
    const ruleA = StyleRule.create({ property: "color", value: "red" });
    const ruleB = StyleRule.create({ property: "color", value: "blue" });
    collector.updateModule("a.ts", [ruleA]);
    collector.updateModule("b.ts", [ruleB]);

    collector.updateModule("a.ts", []);
    expect(collector.compile()).toBe(ruleB.toCss());

    collector.removeModule("b.ts");
    expect(collector.compile()).toBe("");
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
