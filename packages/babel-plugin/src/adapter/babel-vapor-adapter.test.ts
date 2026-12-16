import { transformSync } from "@babel/core";
import { describe, it, expect } from "vitest";
import { BabelVaporAdapter } from "./babel-vapor-adapter";

function runWithAdapter(code: string, options = {}) {
  const adapter = new BabelVaporAdapter(options);
  return transformSync(code, {
    filename: "/repo/src/Button.tsx",
    plugins: [
      () => ({
        visitor: {
          Program(path, pass) {
            adapter.onProgramEnter(path, pass);
          },
        },
      }),
    ],
  });
}

describe("BabelVaporAdapter", () => {
  it("transforms defineStyles and defineVar and attaches metadata", () => {
    const result = runWithAdapter(
      `
      import { defineStyles, defineVar } from "vaporcss";
      const accent = defineVar("blue");
      const styles = defineStyles({
        btn: { color: "red" }
      });
      const color = accent;
      `,
      { classPrefix: "app-" }
    );

    expect(result?.code).toContain("--vcp-");
    expect(result?.code).toContain("app-c3a1782");
    const meta = result?.metadata as {
      vaporcss?: { rules: [string, string][] };
    };
    expect(meta.vaporcss?.rules).toEqual([
      ["app-c3a1782", ".app-c3a1782{color:red;}"],
    ]);
  });

  it("skips files without vaporcss imports", () => {
    const result = runWithAdapter(`const x = 1 + 2;`);

    expect(result?.code).toBe("const x = 1 + 2;");
    const meta = result?.metadata as { vaporcss?: { rules: unknown[] } };
    expect(meta.vaporcss?.rules).toEqual([]);
  });
});
