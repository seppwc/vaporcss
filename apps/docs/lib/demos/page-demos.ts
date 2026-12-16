import {
  CssVariable,
  GlobalStyleCompiler,
  KeyframesCompiler,
  StyleCompiler,
  Stylesheet,
  ThemeCompiler,
  type GlobalStylesInput,
  type StyleDeclarations,
  type ThemeInput,
} from "@vaporcss/core";
import type { DemoScene } from "../../components/feature-demo";

function normalizeStyleKeys(
  obj: Record<string, unknown>
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [rawKey, value] of Object.entries(obj)) {
    const varMatch = rawKey.match(/^var\((--[^,)]+)/);
    const key = varMatch ? varMatch[1] : rawKey;

    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      result[key] = normalizeStyleKeys(value as Record<string, unknown>);
    } else {
      result[key] = value;
    }
  }

  return result;
}

function formatClassMapJs(classMap: Record<string, string>): string {
  const entries = Object.entries(classMap)
    .map(([key, value]) => `  ${key}: "${value}",`)
    .join("\n");
  return `const styles = {\n${entries}\n};`;
}

function compileStyles(
  stylesInput: Record<string, Record<string, unknown>>,
  keyframesInput?: Record<string, Record<string, string | number>>
): {
  classMap: Record<string, string>;
  cssOutput: string;
  ruleCount: number;
  animationName?: string;
} {
  const stylesheet = new Stylesheet();
  const styleCompiler = new StyleCompiler();
  let animationName: string | undefined;

  if (keyframesInput) {
    const keyframesCompiler = new KeyframesCompiler();
    const compiledKeyframes = keyframesCompiler.compile(keyframesInput);
    stylesheet.addRules(compiledKeyframes.rules);
    animationName = compiledKeyframes.animationName;
  }

  const normalized = normalizeStyleKeys(stylesInput) as Record<
    string,
    StyleDeclarations
  >;
  const { classMap, rules } = styleCompiler.compile(normalized);
  stylesheet.addRules(rules);

  return {
    classMap,
    cssOutput: stylesheet.compile(),
    ruleCount: stylesheet.getRules().length,
    animationName,
  };
}

function compileGlobal(input: GlobalStylesInput): {
  cssOutput: string;
  ruleCount: number;
} {
  const stylesheet = new Stylesheet();
  const compiler = new GlobalStyleCompiler();
  const { rules } = compiler.compile(input);
  stylesheet.addRules(rules);

  return {
    cssOutput: stylesheet.compile(),
    ruleCount: stylesheet.getRules().length,
  };
}

function compileThemeWithStyles(
  themeInput: ThemeInput,
  extraStyles?: Record<string, Record<string, unknown>>
): {
  themeObject: Record<string, unknown>;
  classMap: Record<string, string>;
  cssOutput: string;
  ruleCount: number;
} {
  const stylesheet = new Stylesheet();
  const themeCompiler = new ThemeCompiler();
  const { themeObject, rules: themeRules } = themeCompiler.compile(themeInput);
  stylesheet.addRules(themeRules);

  let classMap: Record<string, string> = {};
  if (extraStyles) {
    const styleCompiler = new StyleCompiler();
    const normalized = normalizeStyleKeys(extraStyles) as Record<
      string,
      StyleDeclarations
    >;
    const compiled = styleCompiler.compile(normalized);
    stylesheet.addRules(compiled.rules);
    classMap = compiled.classMap;
  }

  return {
    themeObject: themeObject as Record<string, unknown>,
    classMap,
    cssOutput: stylesheet.compile(),
    ruleCount: stylesheet.getRules().length,
  };
}

// 1. Defining Styles (styles/defining-styles.mdx)
export const DEFINING_STYLES_SCENES: DemoScene[] = (() => {
  const baseCard: Record<string, unknown> = {
    padding: "18px",
    borderRadius: "10px",
    backgroundColor: "#1e1b4b",
    color: "#ffffff",
    fontFamily: "system-ui, sans-serif",
  };
  const baseBtn: Record<string, unknown> = {
    marginTop: "12px",
    padding: "8px 16px",
    borderRadius: "8px",
    backgroundColor: "#6366f1",
    color: "#ffffff",
    fontWeight: 600,
    fontSize: "13px",
    border: "none",
    cursor: "pointer",
    transition: "background-color 150ms ease",
  };

  const s1 = compileStyles({ container: baseCard, button: baseBtn });
  const s2 = compileStyles({
    container: baseCard,
    button: {
      ...baseBtn,
      ":hover": { backgroundColor: "#818cf8" },
      ":focus-visible": { outline: "2px solid #ffffff" },
    },
  });
  const s3 = compileStyles({
    container: {
      ...baseCard,
      "&::before": {
        content: '"VaporCSS"',
        display: "block",
        fontSize: "11px",
        color: "#a5b4fc",
        marginBottom: "6px",
      },
      "& > p": {
        margin: "0",
        color: "#e0e7ff",
        fontSize: "14px",
      },
    },
    button: {
      ...baseBtn,
      ":hover": { backgroundColor: "#818cf8" },
      ":focus-visible": { outline: "2px solid #ffffff" },
    },
  });
  const s4 = compileStyles({
    container: {
      ...baseCard,
      "&::before": {
        content: '"VaporCSS"',
        display: "block",
        fontSize: "11px",
        color: "#a5b4fc",
        marginBottom: "6px",
      },
      "& > p": {
        margin: "0",
        color: "#e0e7ff",
        fontSize: "14px",
      },
      "@media (min-width: 640px)": {
        padding: "22px",
      },
      "@supports (display: grid)": {
        display: "grid",
        gap: "8px",
      },
    },
    button: {
      ...baseBtn,
      ":hover": { backgroundColor: "#818cf8" },
      ":focus-visible": { outline: "2px solid #ffffff" },
    },
  });

  return [
    {
      id: "base",
      stepNumber: 1,
      label: "defineStyles",
      featureTag: "Atomic Classes",
      filename: "MyComponent.tsx",
      sourceLines: [
        { text: 'import { defineStyles } from "vaporcss";', highlight: true },
        { text: "" },
        { text: "const styles = defineStyles({", highlight: true },
        { text: "  container: {", highlight: true },
        { text: '    padding: "18px",', highlight: true },
        { text: '    borderRadius: "10px",', highlight: true },
        { text: '    backgroundColor: "#1e1b4b",', highlight: true },
        { text: '    color: "#ffffff",', highlight: true },
        { text: "  },", highlight: true },
        { text: "  button: {", highlight: true },
        { text: '    padding: "8px 16px",', highlight: true },
        { text: '    borderRadius: "8px",', highlight: true },
        { text: '    backgroundColor: "#6366f1",', highlight: true },
        { text: '    color: "#ffffff",', highlight: true },
        { text: "  },", highlight: true },
        { text: "});", highlight: true },
      ],
      jsOutput: `// Compiled atomic class strings\n${formatClassMapJs(s1.classMap)}`,
      cssOutput: s1.cssOutput,
      classMap: s1.classMap,
      ruleCount: s1.ruleCount,
    },
    {
      id: "pseudo",
      stepNumber: 2,
      label: "LVHA Pseudo",
      featureTag: ":hover / :focus-visible",
      filename: "MyComponent.tsx",
      sourceLines: [
        { text: 'import { defineStyles } from "vaporcss";' },
        { text: "" },
        { text: "const styles = defineStyles({" },
        { text: '  container: { padding: "18px", backgroundColor: "#1e1b4b", color: "#ffffff" },' },
        { text: "  button: {" },
        { text: '    padding: "8px 16px",' },
        { text: '    borderRadius: "8px",' },
        { text: '    backgroundColor: "#6366f1",' },
        { text: '    color: "#ffffff",' },
        { text: '    ":hover": {', highlight: true },
        { text: '      backgroundColor: "#818cf8",', highlight: true },
        { text: "    },", highlight: true },
        { text: '    ":focus-visible": {', highlight: true },
        { text: '      outline: "2px solid #ffffff",', highlight: true },
        { text: "    },", highlight: true },
        { text: "  }," },
        { text: "});" },
      ],
      jsOutput: `// Pseudo-classes append atomic classes\n${formatClassMapJs(s2.classMap)}`,
      cssOutput: s2.cssOutput,
      classMap: s2.classMap,
      ruleCount: s2.ruleCount,
      simulateHover: true,
    },
    {
      id: "combinators",
      stepNumber: 3,
      label: "Combinators",
      featureTag: "&::before / & > p",
      filename: "MyComponent.tsx",
      sourceLines: [
        { text: 'import { defineStyles } from "vaporcss";' },
        { text: "" },
        { text: "const styles = defineStyles({" },
        { text: "  container: {" },
        { text: '    padding: "18px",' },
        { text: '    backgroundColor: "#1e1b4b",' },
        { text: '    "&::before": {', highlight: true },
        { text: '      content: \'"VaporCSS"\',', highlight: true },
        { text: '      display: "block",', highlight: true },
        { text: '      color: "#a5b4fc",', highlight: true },
        { text: "    },", highlight: true },
        { text: '    "& > p": {', highlight: true },
        { text: '      color: "#e0e7ff",', highlight: true },
        { text: "    },", highlight: true },
        { text: "  }," },
        { text: "  button: { /* ... */ }," },
        { text: "});" },
      ],
      jsOutput: `// Selectors & combinators compile cleanly\n${formatClassMapJs(s3.classMap)}`,
      cssOutput: s3.cssOutput,
      classMap: s3.classMap,
      ruleCount: s3.ruleCount,
    },
    {
      id: "queries",
      stepNumber: 4,
      label: "@media / @supports",
      featureTag: "At-Rules",
      filename: "MyComponent.tsx",
      sourceLines: [
        { text: 'import { defineStyles } from "vaporcss";' },
        { text: "" },
        { text: "const styles = defineStyles({" },
        { text: "  container: {" },
        { text: '    padding: "18px",' },
        { text: '    backgroundColor: "#1e1b4b",' },
        { text: '    "@media (min-width: 640px)": {', highlight: true },
        { text: '      padding: "22px",', highlight: true },
        { text: "    },", highlight: true },
        { text: '    "@supports (display: grid)": {', highlight: true },
        { text: '      display: "grid",', highlight: true },
        { text: '      gap: "8px",', highlight: true },
        { text: "    },", highlight: true },
        { text: "  }," },
        { text: "  button: { /* ... */ }," },
        { text: "});" },
      ],
      jsOutput: `// @media and @supports ordered automatically\n${formatClassMapJs(s4.classMap)}`,
      cssOutput: s4.cssOutput,
      classMap: s4.classMap,
      ruleCount: s4.ruleCount,
    },
  ];
})();

// 2. Using Styles (styles/using-styles.mdx)
export const USING_STYLES_SCENES: DemoScene[] = (() => {
  const s1 = compileStyles({
    container: {
      padding: "18px",
      borderRadius: "10px",
      backgroundColor: "#18181b",
      border: "1px solid #27272a",
      color: "#f4f4f5",
      fontFamily: "system-ui, sans-serif",
    },
    button: {
      marginTop: "12px",
      padding: "8px 16px",
      borderRadius: "6px",
      backgroundColor: "#4f46e5",
      color: "#ffffff",
      border: "none",
      fontWeight: 600,
      fontSize: "13px",
      cursor: "pointer",
    },
  });

  const s2 = compileStyles({
    container: {
      padding: "18px",
      borderRadius: "10px",
      backgroundColor: "#18181b",
      border: "1px solid #27272a",
      color: "#f4f4f5",
      fontFamily: "system-ui, sans-serif",
    },
    base: {
      marginTop: "12px",
      borderRadius: "6px",
      padding: "8px 16px",
      color: "#ffffff",
      border: "none",
      fontWeight: 600,
      fontSize: "13px",
      cursor: "pointer",
    },
    primary: {
      backgroundColor: "#4f46e5",
    },
    secondary: {
      backgroundColor: "#3f3f46",
    },
  });

  const slideFrames = {
    from: { opacity: 0, transform: "translateY(8px)" },
    to: { opacity: 1, transform: "translateY(0)" },
  };
  const preSlide = new KeyframesCompiler().compile(slideFrames);
  const s3 = compileStyles(
    {
      panel: {
        padding: "18px",
        borderRadius: "10px",
        backgroundColor: "#18181b",
        border: "1px solid #27272a",
        color: "#f4f4f5",
        fontFamily: "system-ui, sans-serif",
        animation: `${preSlide.animationName} 350ms ease-out`,
      },
      base: {
        marginTop: "12px",
        borderRadius: "6px",
        padding: "8px 16px",
        color: "#ffffff",
        border: "none",
        fontWeight: 600,
        fontSize: "13px",
        cursor: "pointer",
      },
      primary: {
        backgroundColor: "#4f46e5",
      },
    },
    slideFrames
  );

  return [
    {
      id: "colocated",
      stepNumber: 1,
      label: "Co-Located",
      featureTag: "Same File",
      filename: "Button.tsx",
      sourceLines: [
        { text: 'import { defineStyles } from "vaporcss";', highlight: true },
        { text: "" },
        { text: "const styles = defineStyles({", highlight: true },
        { text: '  container: { padding: "18px", backgroundColor: "#18181b", color: "#f4f4f5" },', highlight: true },
        { text: '  button: { padding: "8px 16px", backgroundColor: "#4f46e5", color: "#fff" },', highlight: true },
        { text: "});", highlight: true },
        { text: "" },
        { text: "export function MyComponent() {" },
        { text: "  return (" },
        { text: "    <div className={styles.container}>" },
        { text: "      <button className={styles.button}>Click me</button>" },
        { text: "    </div>" },
        { text: "  );" },
        { text: "}" },
      ],
      jsOutput: formatClassMapJs(s1.classMap),
      cssOutput: s1.cssOutput,
      classMap: s1.classMap,
      ruleCount: s1.ruleCount,
      meta: { mode: "colocated" },
    },
    {
      id: "variants",
      stepNumber: 2,
      label: "Shared Variants",
      featureTag: "button.css.ts",
      filename: "button.css.ts",
      sourceLines: [
        { text: 'import { defineStyles } from "vaporcss";' },
        { text: "" },
        { text: "export const buttonStyles = defineStyles({", highlight: true },
        { text: "  base: {", highlight: true },
        { text: '    borderRadius: "6px",', highlight: true },
        { text: '    padding: "8px 16px",', highlight: true },
        { text: '    color: "#ffffff",', highlight: true },
        { text: "  },", highlight: true },
        { text: '  primary: { backgroundColor: "#4f46e5" },', highlight: true },
        { text: '  secondary: { backgroundColor: "#3f3f46" },', highlight: true },
        { text: "});", highlight: true },
        { text: "" },
        { text: "// <button className={`${buttonStyles.base} ${buttonStyles[variant]}`} />" },
      ],
      jsOutput: `export const buttonStyles = {\n  base: "${s2.classMap.base}",\n  primary: "${s2.classMap.primary}",\n  secondary: "${s2.classMap.secondary}",\n};`,
      cssOutput: s2.cssOutput,
      classMap: s2.classMap,
      ruleCount: s2.ruleCount,
      meta: { mode: "variants" },
    },
    {
      id: "keyframes",
      stepNumber: 3,
      label: "With Keyframes",
      featureTag: "defineKeyframes",
      filename: "Panel.tsx",
      sourceLines: [
        { text: 'import { defineKeyframes, defineStyles } from "vaporcss";', highlight: true },
        { text: "" },
        { text: "const slideUp = defineKeyframes({", highlight: true },
        { text: '  from: { opacity: 0, transform: "translateY(8px)" },', highlight: true },
        { text: '  to: { opacity: 1, transform: "translateY(0)" },', highlight: true },
        { text: "});", highlight: true },
        { text: "" },
        { text: "const styles = defineStyles({" },
        { text: "  panel: {", highlight: true },
        { text: "    animation: `${slideUp} 350ms ease-out`,", highlight: true },
        { text: "  },", highlight: true },
        { text: "});" },
      ],
      jsOutput: `const slideUp = "${s3.animationName}";\n${formatClassMapJs(s3.classMap)}`,
      cssOutput: s3.cssOutput,
      classMap: s3.classMap,
      ruleCount: s3.ruleCount,
      meta: { mode: "keyframes" },
    },
  ];
})();

// 3. Keyframes (styles/keyframes.mdx)
export const KEYFRAMES_SCENES: DemoScene[] = (() => {
  const fadeFrames = {
    from: { opacity: 0.25, transform: "translateY(6px)" },
    to: { opacity: 1, transform: "translateY(0)" },
  };
  const preFade = new KeyframesCompiler().compile(fadeFrames);
  const s1 = compileStyles(
    {
      card: {
        padding: "18px 20px",
        borderRadius: "10px",
        backgroundColor: "#171717",
        border: "1px solid #262626",
        color: "#f3f4f6",
        fontFamily: "system-ui, sans-serif",
        animationName: preFade.animationName,
        animationDuration: "1.4s",
        animationTimingFunction: "ease-in-out",
        animationIterationCount: "infinite",
        animationDirection: "alternate",
      },
    },
    fadeFrames
  );

  const pulseFrames = {
    "0%": { transform: "scale(1)" },
    "50%": { transform: "scale(1.05)" },
    "100%": { transform: "scale(1)" },
  };
  const prePulse = new KeyframesCompiler().compile(pulseFrames);
  const s2 = compileStyles(
    {
      card: {
        padding: "18px 20px",
        borderRadius: "10px",
        backgroundColor: "#171717",
        border: "1px solid #38bdf8",
        color: "#f3f4f6",
        fontFamily: "system-ui, sans-serif",
        animationName: prePulse.animationName,
        animationDuration: "1.5s",
        animationTimingFunction: "ease-in-out",
        animationIterationCount: "infinite",
      },
    },
    pulseFrames
  );

  return [
    {
      id: "fade",
      stepNumber: 1,
      label: "from / to",
      featureTag: "defineKeyframes",
      filename: "Card.tsx",
      sourceLines: [
        { text: 'import { defineKeyframes, defineStyles } from "vaporcss";', highlight: true },
        { text: "" },
        { text: "const fadeIn = defineKeyframes({", highlight: true },
        { text: '  from: { opacity: 0.25, transform: "translateY(6px)" },', highlight: true },
        { text: '  to: { opacity: 1, transform: "translateY(0)" },', highlight: true },
        { text: "});", highlight: true },
        { text: "" },
        { text: "const styles = defineStyles({", highlight: true },
        { text: "  card: {", highlight: true },
        { text: "    animationName: fadeIn,", highlight: true },
        { text: '    animationDuration: "1.4s",', highlight: true },
        { text: '    animationTimingFunction: "ease-in-out",', highlight: true },
        { text: "  },", highlight: true },
        { text: "});", highlight: true },
      ],
      jsOutput: `const fadeIn = "${s1.animationName}";\n\n${formatClassMapJs(s1.classMap)}`,
      cssOutput: s1.cssOutput,
      classMap: s1.classMap,
      ruleCount: s1.ruleCount,
      meta: { label: "fadeIn (from → to)" },
    },
    {
      id: "pulse",
      stepNumber: 2,
      label: "Percentage Stops",
      featureTag: "0% / 50% / 100%",
      filename: "Card.tsx",
      sourceLines: [
        { text: 'import { defineKeyframes, defineStyles } from "vaporcss";' },
        { text: "" },
        { text: "const pulse = defineKeyframes({", highlight: true },
        { text: '  "0%": { transform: "scale(1)" },', highlight: true },
        { text: '  "50%": { transform: "scale(1.05)" },', highlight: true },
        { text: '  "100%": { transform: "scale(1)" },', highlight: true },
        { text: "});", highlight: true },
        { text: "" },
        { text: "const styles = defineStyles({" },
        { text: "  card: {" },
        { text: "    animationName: pulse,", highlight: true },
        { text: '    animationDuration: "1.5s",', highlight: true },
        { text: '    animationTimingFunction: "ease-in-out",', highlight: true },
        { text: "  }," },
        { text: "});" },
      ],
      jsOutput: `const pulse = "${s2.animationName}";\n\n${formatClassMapJs(s2.classMap)}`,
      cssOutput: s2.cssOutput,
      classMap: s2.classMap,
      ruleCount: s2.ruleCount,
      meta: { label: "pulse (0% → 50% → 100%)" },
    },
  ];
})();

// 4. Global Styles (styles/global-styles.mdx)
export const GLOBAL_STYLES_SCENES: DemoScene[] = (() => {
  const g1 = compileGlobal({
    ":root": {
      "--font-sans": "system-ui, sans-serif",
      "--surface": "#171717",
    },
    "*, *::before, *::after": {
      boxSizing: "border-box",
    },
    "html, body": {
      margin: 0,
      fontFamily: "var(--font-sans)",
    },
  });

  const g2 = compileGlobal({
    ":root": {
      "--font-sans": "system-ui, sans-serif",
      "--surface": "#171717",
      "--accent": "#38bdf8",
    },
    a: {
      color: "var(--accent)",
      textDecoration: "none",
      ":hover": {
        textDecoration: "underline",
      },
    },
    "@media (prefers-color-scheme: dark)": {
      body: {
        backgroundColor: "#111",
      },
    },
  });

  return [
    {
      id: "reset",
      stepNumber: 1,
      label: ":root & Reset",
      featureTag: "defineGlobalStyles",
      filename: "globals.ts",
      sourceLines: [
        { text: 'import { defineGlobalStyles } from "vaporcss";', highlight: true },
        { text: "" },
        { text: "defineGlobalStyles({", highlight: true },
        { text: '  ":root": {', highlight: true },
        { text: '    "--font-sans": "system-ui, sans-serif",', highlight: true },
        { text: '    "--surface": "#171717",', highlight: true },
        { text: "  },", highlight: true },
        { text: '  "*, *::before, *::after": {', highlight: true },
        { text: '    boxSizing: "border-box",', highlight: true },
        { text: "  },", highlight: true },
        { text: '  "html, body": {', highlight: true },
        { text: "    margin: 0,", highlight: true },
        { text: '    fontFamily: "var(--font-sans)",', highlight: true },
        { text: "  },", highlight: true },
        { text: "});", highlight: true },
      ],
      jsOutput: "// defineGlobalStyles evaporates completely at build time\n",
      cssOutput: g1.cssOutput,
      classMap: {},
      ruleCount: g1.ruleCount,
      disablePreviewStyleInjection: true,
      meta: { hasLink: false },
    },
    {
      id: "nested",
      stepNumber: 2,
      label: "Selectors & @media",
      featureTag: "Unscoped Rules",
      filename: "globals.ts",
      sourceLines: [
        { text: 'import { defineGlobalStyles } from "vaporcss";' },
        { text: "" },
        { text: "defineGlobalStyles({" },
        { text: '  ":root": { "--accent": "#38bdf8" },', highlight: true },
        { text: "  a: {", highlight: true },
        { text: '    color: "var(--accent)",', highlight: true },
        { text: '    textDecoration: "none",', highlight: true },
        { text: '    ":hover": { textDecoration: "underline" },', highlight: true },
        { text: "  },", highlight: true },
        { text: '  "@media (prefers-color-scheme: dark)": {', highlight: true },
        { text: '    body: { backgroundColor: "#111" },', highlight: true },
        { text: "  },", highlight: true },
        { text: "});" },
      ],
      jsOutput: "// Zero JS emitted — all rules written to vapor.css\n",
      cssOutput: g2.cssOutput,
      classMap: {},
      ruleCount: g2.ruleCount,
      disablePreviewStyleInjection: true,
      meta: { hasLink: true },
    },
  ];
})();

// 5. Defining Variables (themes/defining-variables.mdx)
export const DEFINING_VARS_SCENES: DemoScene[] = (() => {
  const v1 = CssVariable.create({
    name: "primary",
    scopeKey: "def-var",
    fallbacks: ["indigo"],
  });
  const expr1 = v1.toVarExpression();
  const s1 = compileStyles({
    container: {
      padding: "18px",
      borderRadius: "10px",
      backgroundColor: expr1,
      color: "white",
      fontFamily: "system-ui, sans-serif",
    },
    button: {
      marginTop: "12px",
      padding: "8px 14px",
      borderRadius: "6px",
      backgroundColor: "rgba(255,255,255,0.16)",
      color: "white",
      border: "1px solid rgba(255,255,255,0.25)",
      fontWeight: 600,
      fontSize: "13px",
    },
  });

  const fontVar = CssVariable.create({
    name: "font",
    scopeKey: "def-var",
    fallbacks: ["ui-monospace", "monospace"],
  });
  const fontExpr = fontVar.toVarExpression();
  const s2 = compileStyles({
    container: {
      padding: "18px",
      borderRadius: "10px",
      backgroundColor: expr1,
      color: "white",
      fontFamily: fontExpr,
    },
    button: {
      marginTop: "12px",
      padding: "8px 14px",
      borderRadius: "6px",
      backgroundColor: "rgba(255,255,255,0.16)",
      color: "white",
      border: "1px solid rgba(255,255,255,0.25)",
      fontWeight: 600,
      fontSize: "13px",
    },
  });

  return [
    {
      id: "single",
      stepNumber: 1,
      label: "Single Fallback",
      featureTag: "defineVar",
      filename: "MyComponent.tsx",
      sourceLines: [
        { text: 'import { defineStyles, defineVar } from "vaporcss";', highlight: true },
        { text: "" },
        { text: 'const primary = defineVar("indigo");', highlight: true },
        { text: "" },
        { text: "const styles = defineStyles({", highlight: true },
        { text: "  container: {", highlight: true },
        { text: "    backgroundColor: primary,", highlight: true },
        { text: '    color: "white",', highlight: true },
        { text: '    padding: "18px",', highlight: true },
        { text: "  },", highlight: true },
        { text: "  button: {", highlight: true },
        { text: '    backgroundColor: "rgba(255,255,255,0.16)",', highlight: true },
        { text: '    color: "white",', highlight: true },
        { text: "  },", highlight: true },
        { text: "});", highlight: true },
      ],
      jsOutput: `const primary = "${expr1}";\n\n${formatClassMapJs(s1.classMap)}`,
      cssOutput: s1.cssOutput,
      classMap: s1.classMap,
      ruleCount: s1.ruleCount,
      meta: { fallbackLabel: "indigo" },
    },
    {
      id: "multi",
      stepNumber: 2,
      label: "Fallback Array",
      featureTag: "Multiple Fallbacks",
      filename: "MyComponent.tsx",
      sourceLines: [
        { text: 'import { defineStyles, defineVar } from "vaporcss";' },
        { text: "" },
        { text: 'const primary = defineVar("indigo");' },
        { text: 'const font = defineVar(["ui-monospace", "monospace"]);', highlight: true },
        { text: "" },
        { text: "const styles = defineStyles({" },
        { text: "  container: {" },
        { text: "    backgroundColor: primary," },
        { text: "    fontFamily: font,", highlight: true },
        { text: '    color: "white",' },
        { text: '    padding: "18px",' },
        { text: "  }," },
        { text: "  button: {" },
        { text: '    backgroundColor: "rgba(255,255,255,0.16)",' },
        { text: '    color: "white",' },
        { text: "  }," },
        { text: "});" },
      ],
      jsOutput: `const primary = "${expr1}";\nconst font = "${fontExpr}";\n\n${formatClassMapJs(s2.classMap)}`,
      cssOutput: s2.cssOutput,
      classMap: s2.classMap,
      ruleCount: s2.ruleCount,
      meta: { fallbackLabel: "ui-monospace, monospace" },
    },
  ];
})();

// 6. Using Variables (themes/using-variables.mdx)
export const USING_VARS_SCENES: DemoScene[] = (() => {
  const primary = CssVariable.create({
    name: "primary",
    scopeKey: "use-var",
    fallbacks: ["indigo"],
  });
  const expr = primary.toVarExpression();
  const varName = expr.match(/^var\((--[^,)]+)/)?.[1] ?? "--primary";

  const s1 = compileStyles({
    container: {
      padding: "18px",
      borderRadius: "10px",
      backgroundColor: expr,
      color: "white",
      fontFamily: "system-ui, sans-serif",
    },
    button: {
      [expr]: "crimson",
      marginTop: "12px",
      padding: "8px 14px",
      borderRadius: "6px",
      backgroundColor: expr,
      color: "white",
      border: "1px solid rgba(255,255,255,0.25)",
      fontWeight: 600,
      fontSize: "13px",
      cursor: "pointer",
    },
  });

  const s2 = compileStyles({
    container: {
      padding: "18px",
      borderRadius: "10px",
      backgroundColor: expr,
      color: "white",
      fontFamily: "system-ui, sans-serif",
    },
    button: {
      marginTop: "12px",
      padding: "8px 14px",
      borderRadius: "6px",
      backgroundColor: expr,
      color: "white",
      border: "1px solid rgba(255,255,255,0.25)",
      fontWeight: 600,
      fontSize: "13px",
      cursor: "pointer",
    },
  });

  return [
    {
      id: "static-override",
      stepNumber: 1,
      label: "In defineStyles",
      featureTag: "[variable]: value",
      filename: "MyComponent.tsx",
      sourceLines: [
        { text: 'import { defineStyles, defineVar } from "vaporcss";' },
        { text: "" },
        { text: 'const primary = defineVar("indigo");' },
        { text: "" },
        { text: "const styles = defineStyles({" },
        { text: "  container: {" },
        { text: "    backgroundColor: primary," },
        { text: '    color: "white",' },
        { text: "  }," },
        { text: "  button: {", highlight: true },
        { text: '    [primary]: "crimson",', highlight: true },
        { text: "    backgroundColor: primary,", highlight: true },
        { text: "  },", highlight: true },
        { text: "});" },
      ],
      jsOutput: `${formatClassMapJs(s1.classMap)}`,
      cssOutput: s1.cssOutput,
      classMap: s1.classMap,
      ruleCount: s1.ruleCount,
      meta: { inlineMode: false, varName },
    },
    {
      id: "inline-override",
      stepNumber: 2,
      label: "Inline style",
      featureTag: "Dynamic Runtime",
      filename: "MyComponent.tsx",
      sourceLines: [
        { text: 'import { defineStyles, defineVar } from "vaporcss";' },
        { text: "" },
        { text: 'const primary = defineVar("indigo");' },
        { text: "" },
        { text: "const styles = defineStyles({" },
        { text: "  container: { backgroundColor: primary, color: \"white\" }," },
        { text: "  button: { backgroundColor: primary }," },
        { text: "});" },
        { text: "" },
        { text: "export function MyComponent({ active }: { active: boolean }) {", highlight: true },
        { text: "  return (", highlight: true },
        { text: "    <button", highlight: true },
        { text: "      className={styles.button}", highlight: true },
        { text: '      style={{ [primary]: active ? "crimson" : undefined }}', highlight: true },
        { text: "    >Toggle</button>", highlight: true },
        { text: "  );", highlight: true },
        { text: "}", highlight: true },
      ],
      jsOutput: `${formatClassMapJs(s2.classMap)}\n\n// [primary] compiles to "${varName}" in inline style:\n// style={{ "${varName}": active ? "crimson" : undefined }}`,
      cssOutput: s2.cssOutput,
      classMap: s2.classMap,
      ruleCount: s2.ruleCount,
      meta: { inlineMode: true, varName },
    },
  ];
})();

// 7. Defining Themes (themes/defining-themes.mdx)
export const DEFINING_THEMES_SCENES: DemoScene[] = (() => {
  const t1 = compileThemeWithStyles({
    variables: {
      colors: {
        primary: "#38bdf8",
        surface: "#171717",
      },
      space: {
        sm: "0.5rem",
      },
    },
  });

  const t2 = compileThemeWithStyles({
    variables: {
      colors: {
        primary: "#38bdf8",
        surface: "#171717",
      },
      space: {
        sm: "0.5rem",
      },
    },
    composition: {
      stack: {
        display: "flex",
        flexDirection: "column",
        gap: "10px",
      },
    },
    block: {
      card: {
        padding: "18px",
        borderRadius: "10px",
        backgroundColor: "#171717",
        border: "1px solid #262626",
        color: "#f3f4f6",
        fontFamily: "system-ui, sans-serif",
      },
    },
  });

  const t3Theme = new ThemeCompiler().compile({
    variables: {
      colors: {
        primary: "#38bdf8",
        surface: "#171717",
      },
    },
    composition: {
      stack: {
        display: "flex",
        flexDirection: "column",
        gap: "10px",
      },
    },
    block: {
      card: {
        padding: "18px",
        borderRadius: "10px",
        backgroundColor: "#171717",
        border: "1px solid #262626",
        color: "#f3f4f6",
        fontFamily: "system-ui, sans-serif",
      },
    },
    keyframes: {
      glow: {
        "0%, 100%": { opacity: 1 },
        "50%": { opacity: 0.6 },
      },
    },
  });

  const themeObj = t3Theme.themeObject as {
    colors: { primary: string };
    variables: { colors: { primary: string } };
    composition: { stack: string };
    block: { card: string };
    keyframes: { glow: string };
  };

  const t3 = compileThemeWithStyles(
    {
      variables: {
        colors: {
          primary: "#38bdf8",
          surface: "#171717",
        },
      },
      composition: {
        stack: {
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        },
      },
      block: {
        card: {
          padding: "18px",
          borderRadius: "10px",
          backgroundColor: "#171717",
          border: "1px solid #262626",
          color: "#f3f4f6",
          fontFamily: "system-ui, sans-serif",
        },
      },
      keyframes: {
        glow: {
          "0%, 100%": { opacity: 1 },
          "50%": { opacity: 0.6 },
        },
      },
    },
    {
      highlight: {
        color: themeObj.colors.primary,
        [themeObj.variables.colors.primary]: "#f472b6",
        animation: `${themeObj.keyframes.glow} 2s ease-in-out infinite`,
      },
    }
  );

  return [
    {
      id: "tokens",
      stepNumber: 1,
      label: "@layer theme",
      featureTag: "variables",
      filename: "theme.ts",
      sourceLines: [
        { text: 'import { defineTheme } from "vaporcss";', highlight: true },
        { text: "" },
        { text: "const theme = defineTheme({", highlight: true },
        { text: "  variables: {", highlight: true },
        { text: "    colors: {", highlight: true },
        { text: '      primary: "#38bdf8",', highlight: true },
        { text: '      surface: "#171717",', highlight: true },
        { text: "    },", highlight: true },
        { text: '    space: { sm: "0.5rem" },', highlight: true },
        { text: "  },", highlight: true },
        { text: "});", highlight: true },
      ],
      jsOutput: `const theme = ${JSON.stringify(t1.themeObject, null, 2)};`,
      cssOutput: t1.cssOutput,
      classMap: {},
      ruleCount: t1.ruleCount,
      meta: { step: "tokens", themeObject: t1.themeObject },
    },
    {
      id: "layers",
      stepNumber: 2,
      label: "CUBE Layers",
      featureTag: "composition & block",
      filename: "theme.ts",
      sourceLines: [
        { text: 'import { defineTheme } from "vaporcss";' },
        { text: "" },
        { text: "const theme = defineTheme({" },
        { text: '  variables: { colors: { primary: "#38bdf8", surface: "#171717" } },' },
        { text: "  composition: {", highlight: true },
        { text: "    stack: {", highlight: true },
        { text: '      display: "flex",', highlight: true },
        { text: '      flexDirection: "column",', highlight: true },
        { text: '      gap: "10px",', highlight: true },
        { text: "    },", highlight: true },
        { text: "  },", highlight: true },
        { text: "  block: {", highlight: true },
        { text: '    card: { padding: "18px", borderRadius: "10px" },', highlight: true },
        { text: "  },", highlight: true },
        { text: "});" },
      ],
      jsOutput: `const theme = ${JSON.stringify(t2.themeObject, null, 2)};`,
      cssOutput: t2.cssOutput,
      classMap: {},
      ruleCount: t2.ruleCount,
      meta: { step: "layers", themeObject: t2.themeObject },
    },
    {
      id: "override",
      stepNumber: 3,
      label: "Utility Override",
      featureTag: "theme.keyframes",
      filename: "Card.tsx",
      sourceLines: [
        { text: 'import { defineStyles, defineTheme } from "vaporcss";' },
        { text: "" },
        { text: "const theme = defineTheme({" },
        { text: "  /* ...variables, composition, block... */" },
        { text: "  keyframes: {", highlight: true },
        { text: '    glow: { "0%, 100%": { opacity: 1 }, "50%": { opacity: 0.6 } },', highlight: true },
        { text: "  },", highlight: true },
        { text: "});" },
        { text: "" },
        { text: "const styles = defineStyles({", highlight: true },
        { text: "  highlight: {", highlight: true },
        { text: "    color: theme.colors.primary,", highlight: true },
        { text: '    [theme.variables.colors.primary]: "#f472b6",', highlight: true },
        { text: "    animation: `${theme.keyframes.glow} 2s ease-in-out infinite`,", highlight: true },
        { text: "  },", highlight: true },
        { text: "});", highlight: true },
      ],
      jsOutput: `const theme = ${JSON.stringify(t3.themeObject, null, 2)};\n\n${formatClassMapJs(t3.classMap)}`,
      cssOutput: t3.cssOutput,
      classMap: t3.classMap,
      ruleCount: t3.ruleCount,
      meta: { step: "override", themeObject: t3.themeObject },
    },
  ];
})();
