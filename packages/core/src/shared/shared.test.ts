import { describe, it, expect } from "vitest";
import { hash } from "./hash";
import { isPlainObject } from "./object";
import { kebabize } from "./string";

describe("hash", () => {
  it("produces deterministic hex hashes for key/value pairs", () => {
    expect(hash("color", "red")).toBe(hash("color", "red"));
    expect(hash("color", "red")).not.toBe(hash("color", "blue"));
    expect(hash("", "")).toBe("1");
  });
});

describe("kebabize", () => {
  it("converts camelCase and consecutive uppercase segments to kebab-case", () => {
    expect(kebabize("backgroundColor")).toBe("background-color");
    expect(kebabize("WebkitTransform")).toBe("webkit-transform");
    expect(kebabize("color")).toBe("color");
  });
});

describe("isPlainObject", () => {
  it("returns true for plain objects and false for arrays and primitives", () => {
    expect(isPlainObject({ a: 1 })).toBe(true);
    expect(isPlainObject({})).toBe(true);
    expect(isPlainObject([])).toBe(false);
    expect(isPlainObject(null)).toBe(false);
    expect(isPlainObject("red")).toBe(false);
    expect(isPlainObject(42)).toBe(false);
  });
});
