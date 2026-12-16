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
      themeVarPrefix: "vth-",
      includeClassNames: false,
      fileName: "vapor.css",
      lightningcss: false,
    });
  });

  it("provides sensible defaults when no overrides are given", () => {
    const options = VaporOptions.create();

    expect(options.toJSON()).toEqual({
      env: "production",
      classPrefix: "vpr-",
      varPrefix: "vcp-",
      themeVarPrefix: "vth-",
      includeClassNames: false,
      fileName: "vapor.css",
      lightningcss: false,
    });
  });

  it("defaults includeClassNames to true when env is not production", () => {
    expect(VaporOptions.create({}, "development").includeClassNames).toBe(true);
    expect(VaporOptions.create({}, "test").includeClassNames).toBe(true);
    expect(
      VaporOptions.create({ env: "production", includeClassNames: true })
        .includeClassNames
    ).toBe(true);
  });
});
