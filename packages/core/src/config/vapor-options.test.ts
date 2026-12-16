import { describe, it, expect } from "vitest";
import { VaporOptions } from "./vapor-options";

describe("VaporOptions", () => {
  it("applies explicit defaultEnv and overrides cleanly", () => {
    const overrides = {
      classPrefix: "app-",
      includeClassNames: false,
    };

    const options = VaporOptions.create(overrides, "staging");

    expect(options.toJSON()).toEqual({
      env: "staging",
      classPrefix: "app-",
      varPrefix: "vcp-",
      includeClassNames: false,
      fileName: "vapor.css",
    });
  });

  it("provides sensible defaults when no overrides are given", () => {
    const options = VaporOptions.create();

    expect(options.toJSON()).toEqual({
      env: "production",
      classPrefix: "vpr-",
      varPrefix: "vcp-",
      includeClassNames: true,
      fileName: "vapor.css",
    });
  });
});
