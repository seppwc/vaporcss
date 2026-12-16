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

  it("supports defineVar as both a value and a computed override key", () => {
    const code = `
      import { defineStyles, defineVar } from "vaporcss";
      const primary = defineVar("#38bdf8");
      const styles = defineStyles({
        button: {
          backgroundColor: primary,
          "&:active": {
            transform: "scale(0.97)",
            [primary]: "red",
          },
        },
      });
      export default function App() {
        return <button className={styles.button}>Click</button>;
      }
    `;

    const result = compilePlaygroundCode("react", code);

    expect(result.error).toBeUndefined();
    expect(result.css).toMatch(/background-color:var\(--vcp-[^,]+,#38bdf8\)/);
    expect(result.css).toMatch(/:active\{--vcp-[^:]+:red/);
  });

  it("supports defineKeyframes used inside defineStyles", () => {
    const code = `
      import { defineKeyframes, defineStyles } from "vaporcss";
      const fadeIn = defineKeyframes({
        from: { opacity: 0 },
        to: { opacity: 1 },
      });
      const styles = defineStyles({
        box: {
          animationName: fadeIn,
          animationDuration: "300ms",
        },
      });
      export default function App() {
        return <div className={styles.box}>Animated</div>;
      }
    `;

    const result = compilePlaygroundCode("react", code);

    expect(result.error).toBeUndefined();
    expect(result.css).toContain("@keyframes ");
    expect(result.css).toContain("animation-name:");
  });

  it("supports defineGlobalStyles", () => {
    const code = `
      import { defineGlobalStyles } from "vaporcss";
      defineGlobalStyles({
        "*": {
          boxSizing: "border-box",
        },
      });
      export default function App() {
        return <div>Global</div>;
      }
    `;

    const result = compilePlaygroundCode("react", code);

    expect(result.error).toBeUndefined();
    expect(result.css).toContain("@layer global{*{box-sizing:border-box;}}");
  });

  it("supports defineTheme with variables, composition, block, and keyframes", () => {
    const code = `
      import { defineStyles, defineTheme } from "vaporcss";
      const appTheme = defineTheme({
        variables: {
          color: { accent: "#38bdf8" },
        },
        composition: {
          stack: { display: "flex", flexDirection: "column" },
        },
        block: {
          card: { padding: "16px" },
        },
        keyframes: {
          pulse: {
            "0%": { opacity: 0.5 },
            "100%": { opacity: 1 },
          },
        },
      });
      const styles = defineStyles({
        title: {
          color: appTheme.color.accent,
          animationName: appTheme.keyframes.pulse,
        },
      });
      export default function App() {
        return (
          <div className={\`\${appTheme.composition.stack} \${appTheme.block.card}\`}>
            <span className={styles.title}>Themed</span>
          </div>
        );
      }
    `;

    const result = compilePlaygroundCode("react", code);

    expect(result.error).toBeUndefined();
    expect(result.css).toContain("@layer theme");
    expect(result.css).toContain("@layer composition");
    expect(result.css).toContain("@layer block");
    expect(result.css).toContain("@keyframes ");
  });

  it("supports @media queries and fallback value arrays in defineStyles", () => {
    const code = `
      import { defineStyles } from "vaporcss";
      const styles = defineStyles({
        container: {
          display: ["-webkit-flex", "flex"],
          "@media (min-width: 768px)": {
            padding: "32px",
          },
        },
      });
      export default function App() {
        return <div className={styles.container}>Responsive</div>;
      }
    `;

    const result = compilePlaygroundCode("react", code);

    expect(result.error).toBeUndefined();
    expect(result.css).toContain("display:-webkit-flex;");
    expect(result.css).toContain("display:flex;");
    expect(result.css).toContain("@media (min-width: 768px)");
  });
});
