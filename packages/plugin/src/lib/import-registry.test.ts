import { parseSync, traverse, type NodePath } from "@babel/core";
import type * as t from "@babel/types";
import { describe, it, expect } from "vitest";
import { ImportRegistry } from "./import-registry";

function collectCalls(code: string): NodePath<t.CallExpression>[] {
  const ast = parseSync(code, { sourceType: "module" })!;
  const calls: NodePath<t.CallExpression>[] = [];
  traverse(ast, {
    CallExpression(path) {
      calls.push(path);
    },
  });
  return calls;
}

describe("ImportRegistry", () => {
  it("tracks valid imports and ignores unknown imports", () => {
    const registry = new ImportRegistry();

    registry.registerImport("defineStyles", "defineStyles");
    registry.registerImport("unknownHelper", "unknownHelper");

    expect(registry.hasImport("defineStyles")).toBe(true);
    expect(registry.hasImport("defineVar")).toBe(false);
  });

  it("matches direct and aliased identifier calls", () => {
    const registry = new ImportRegistry();
    registry.registerImport("defineStyles", "ds");
    registry.registerImport("defineVar", "dv");

    const calls = collectCalls("ds({}); dv('red'); other();");

    expect(registry.isCallTo(calls[0]!, "defineStyles")).toBe(true);
    expect(registry.isCallTo(calls[0]!, "defineVar")).toBe(false);
    expect(registry.isCallTo(calls[1]!, "defineVar")).toBe(true);
    expect(registry.isCallTo(calls[2]!, "defineStyles")).toBe(false);
  });

  it("matches namespace member calls", () => {
    const registry = new ImportRegistry();
    registry.registerNamespace("Vapor");

    const calls = collectCalls("Vapor.defineStyles({}); Other.defineStyles({});");

    expect(registry.isCallTo(calls[0]!, "defineStyles")).toBe(true);
    expect(registry.isCallTo(calls[1]!, "defineStyles")).toBe(false);
  });

  it("returns false for non-CallExpression paths", () => {
    const registry = new ImportRegistry();
    const ast = parseSync("const x = 1;", { sourceType: "module" })!;
    let idPath!: NodePath<t.Identifier>;
    traverse(ast, {
      Identifier(path) {
        idPath = path;
      },
    });

    expect(registry.isCallTo(idPath, "defineStyles")).toBe(false);
  });
});
