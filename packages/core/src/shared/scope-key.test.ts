import { describe, it, expect } from "vitest";
import { ScopeKey } from "./scope-key";

describe("ScopeKey", () => {
  it("normalizes both POSIX and Windows file paths", () => {
    const posix = ScopeKey.fromFilename("/repo/src/Button.tsx");
    const win = ScopeKey.fromFilename("C:\\repo\\src\\Button.tsx");

    expect(posix?.value).toBe("src/Button.tsx");
    expect(win?.value).toBe("src/Button.tsx");
  });

  it("returns undefined for empty or missing filenames", () => {
    expect(ScopeKey.fromFilename(undefined)).toBeUndefined();
    expect(ScopeKey.fromFilename("")).toBeUndefined();
  });

  it("preserves single-segment filenames", () => {
    expect(ScopeKey.fromFilename("Button.tsx")?.value).toBe("Button.tsx");
  });
});
