import { describe, it, expect } from "vitest";
import {
  createCssPostProcessor,
  LightningCssProcessor,
} from "./lightningcss-processor";

describe("LightningCssProcessor", () => {
  it("minifies compiled CSS by default", () => {
    const processor = new LightningCssProcessor();

    const output = processor.process(
      ".vpr-a{background:red;}\n.vpr-b{color:white;}"
    );

    expect(output).toBe(".vpr-a{background:red}.vpr-b{color:#fff}");
  });

  it("applies vendor prefixes and modern CSS lowering for configured targets", () => {
    const processor = new LightningCssProcessor({
      minify: true,
      targets: { safari: 12 << 16, chrome: 60 << 16 },
    });

    const output = processor.process(
      ".vpr-a{user-select:none;color:rgb(255 0 0 / 50%);}"
    );

    expect(output).toContain("-webkit-user-select:none");
    expect(output).toContain("rgba(255,0,0,.5)");
  });

  it("returns empty string for empty CSS without invoking lightningcss", () => {
    const processor = new LightningCssProcessor();

    expect(processor.process("")).toBe("");
  });
});

describe("createCssPostProcessor", () => {
  it("returns undefined when lightningcss is disabled or env is not production", () => {
    expect(createCssPostProcessor()).toBeUndefined();
    expect(createCssPostProcessor({ lightningcss: false })).toBeUndefined();
    expect(
      createCssPostProcessor({ env: "development", lightningcss: true })
    ).toBeUndefined();
  });

  it("returns a LightningCssProcessor in production when lightningcss is enabled", () => {
    const processor = createCssPostProcessor({
      env: "production",
      lightningcss: true,
    });

    expect(processor).toBeInstanceOf(LightningCssProcessor);
    expect(processor?.process(".vpr-a{color:white;}")).toBe(
      ".vpr-a{color:#fff}"
    );
  });
});
