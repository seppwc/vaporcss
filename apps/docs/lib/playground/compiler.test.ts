import { describe, expect, it } from "vitest";
import { compilePlaygroundCode } from "./compiler";
import { FRAMEWORK_TEMPLATES, type PlaygroundFramework } from "./templates";

describe("compilePlaygroundCode", () => {
  it.each<PlaygroundFramework>(["react", "vue", "ts"])(
    "compiles the default %s template into CSS rules without errors",
    (framework) => {
      const code = FRAMEWORK_TEMPLATES[framework].code;

      const result = compilePlaygroundCode(framework, code);

      expect(result.error).toBeUndefined();
      expect(result.ruleCount).toBeGreaterThan(0);
      expect(result.css).toContain("vpr-");
    }
  );

  it("returns a React component for the react template", () => {
    const result = compilePlaygroundCode(
      "react",
      FRAMEWORK_TEMPLATES.react.code
    );

    expect(typeof result.reactComponent).toBe("function");
  });

  it("returns a Vue component with render function for the vue template", () => {
    const result = compilePlaygroundCode("vue", FRAMEWORK_TEMPLATES.vue.code);

    expect(result.vueComponent).toBeTypeOf("object");
    expect(typeof (result.vueComponent as { render?: unknown }).render).toBe(
      "function"
    );
  });

  it("returns a render function for the js/ts template", () => {
    const result = compilePlaygroundCode("ts", FRAMEWORK_TEMPLATES.ts.code);

    expect(typeof result.vanillaRender).toBe("function");
  });

  it("returns an error message when code has a syntax error", () => {
    const result = compilePlaygroundCode("react", "export default function ( {");

    expect(result.error).toBeTypeOf("string");
    expect(result.ruleCount).toBe(0);
  });
});
