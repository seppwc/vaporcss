import { StyleRule } from "@vaporcss/core";
import { describe, it, expect } from "vitest";
import { ModuleMetadata, extractRulesFromMeta } from "./module-metadata";

describe("ModuleMetadata", () => {
  it("initializes with empty rules and provided options and scopeKey", () => {
    const meta = ModuleMetadata.create({ classPrefix: "app-" }, "src/App.tsx");

    expect(meta.scopeKey).toBe("src/App.tsx");
    expect(meta.payload).toEqual({
      options: { classPrefix: "app-" },
      rules: [],
    });
  });

  it("adds StyleRule instances and tuples while deduplicating by hash", () => {
    const meta = ModuleMetadata.create({});
    const rule = StyleRule.create({ property: "color", value: "red" });

    meta.addRule(rule);
    meta.addRule(rule.toTuple());

    expect(meta.hasRule(rule.hash)).toBe(true);
    expect(meta.hasRule("vpr-missing")).toBe(false);
    expect(meta.payload.rules).toEqual([rule.toTuple()]);
  });
});

describe("extractRulesFromMeta", () => {
  it("extracts rules array from valid babel metadata", () => {
    const rules = extractRulesFromMeta({
      vaporcss: {
        rules: [["vpr-1", ".vpr-1{color:red;}"]],
      },
    });

    expect(rules).toEqual([["vpr-1", ".vpr-1{color:red;}"]]);
  });

  it("returns undefined for missing or malformed metadata", () => {
    expect(extractRulesFromMeta(undefined)).toBeUndefined();
    expect(extractRulesFromMeta(null)).toBeUndefined();
    expect(extractRulesFromMeta({})).toBeUndefined();
    expect(extractRulesFromMeta({ vaporcss: {} })).toBeUndefined();
    expect(extractRulesFromMeta({ vaporcss: { rules: "invalid" } })).toBeUndefined();
  });
});
