import { describe, it, expect } from "vitest";
import { KeyframesCompiler } from "./keyframes-compiler";

describe("KeyframesCompiler", () => {
  it("compiles keyframe steps into a hashed @keyframes rule and animation name", () => {
    const compiler = new KeyframesCompiler();

    const result = compiler.compile({
      from: { opacity: 0, transform: "translateY(10px)" },
      to: { opacity: 1, transform: "translateY(0)" },
    });

    expect(result.animationName).toMatch(/^vpr-k-[0-9a-f]+$/);
    expect(result.rules.map((rule) => rule.toTuple())).toEqual([
      [
        result.animationName,
        `@keyframes ${result.animationName}{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:translateY(0);}}`,
      ],
    ]);
  });

  it("kebabizes camelCase properties and preserves percentage steps", () => {
    const compiler = new KeyframesCompiler();

    const result = compiler.compile({
      "0%": { backgroundColor: "red" },
      "50%, 100%": { backgroundColor: "blue" },
    });

    expect(result.rules[0]!.toCss()).toBe(
      `@keyframes ${result.animationName}{0%{background-color:red;}50%, 100%{background-color:blue;}}`
    );
  });

  it("renders array fallback values in CSS cascade precedence order", () => {
    const compiler = new KeyframesCompiler();

    const result = compiler.compile({
      from: { color: ["red", "oklch(0.6 0.2 30)"] },
    });

    expect(result.rules[0]!.toCss()).toBe(
      `@keyframes ${result.animationName}{from{color:oklch(0.6 0.2 30);color:red;}}`
    );
  });

  it("returns an empty animation name and no rules when input has no declarations", () => {
    const compiler = new KeyframesCompiler();

    const result = compiler.compile({
      from: {},
      to: { opacity: undefined },
    });

    expect(result.animationName).toBe("");
    expect(result.rules).toEqual([]);
  });

  it("supports custom classPrefix", () => {
    const compiler = new KeyframesCompiler({ classPrefix: "custom-" });

    const result = compiler.compile({
      from: { opacity: 0 },
      to: { opacity: 1 },
    });

    expect(result.animationName).toMatch(/^custom-k-[0-9a-f]+$/);
    expect(result.rules[0]!.toCss()).toContain(
      `@keyframes ${result.animationName}{`
    );
  });

  it("produces identical hashes for identical keyframe definitions", () => {
    const compiler = new KeyframesCompiler();

    const first = compiler.compile({
      from: { opacity: 0 },
      to: { opacity: 1 },
    });
    const second = compiler.compile({
      from: { opacity: 0 },
      to: { opacity: 1 },
    });

    expect(first.animationName).toBe(second.animationName);
  });

  it("rejects empty step names, empty property names, empty fallback arrays, and nested objects", () => {
    const compiler = new KeyframesCompiler();

    expect(() => compiler.compile({ "  ": { opacity: 0 } })).toThrow(
      "keyframe step name must not be empty"
    );
    expect(() => compiler.compile({ from: { "  ": "red" } })).toThrow(
      "property name must not be empty"
    );
    expect(() => compiler.compile({ from: { color: [] } })).toThrow(
      'fallback array for "color" must not be empty'
    );
    expect(() =>
      compiler.compile({
        from: { ":hover": { opacity: 1 } } as never,
      })
    ).toThrow('nested object for ":hover" inside keyframe "from" is not supported');
  });
});
