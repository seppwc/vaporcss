import {
  CssVariable,
  KeyframesCompiler,
  StyleCompiler,
  Stylesheet,
  type StyleDeclarations,
} from "@vaporcss/core";

export type IntroSceneId = "atomic" | "pseudo" | "variables" | "keyframes";

export interface SourceLine {
  text: string;
  highlight?: boolean;
}

export interface IntroScene {
  id: IntroSceneId;
  stepNumber: number;
  label: string;
  featureTag: string;
  sourceLines: SourceLine[];
  jsOutput: string;
  cssOutput: string;
  classMap: Record<string, string>;
  ruleCount: number;
  hasThemedOverride: boolean;
  hasPulseDot: boolean;
  simulateHover: boolean;
}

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

function compileSceneStyles(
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

const BASE_CARD_STYLES: Record<string, unknown> = {
  padding: "20px",
  borderRadius: "12px",
  backgroundColor: "#171717",
  border: "1px solid #262626",
  color: "#f3f4f6",
  fontFamily: "system-ui, -apple-system, sans-serif",
};

const BASE_BADGE_STYLES: Record<string, unknown> = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  fontSize: "12px",
  fontWeight: 600,
  color: "#38bdf8",
};

const BASE_BUTTON_STYLES: Record<string, unknown> = {
  marginTop: "14px",
  padding: "8px 16px",
  borderRadius: "8px",
  backgroundColor: "#38bdf8",
  color: "#0f172a",
  fontWeight: 600,
  fontSize: "13px",
  border: "none",
  cursor: "pointer",
  transition: "background-color 150ms ease, transform 120ms ease",
};

function buildAtomicScene(): IntroScene {
  const compiled = compileSceneStyles({
    card: BASE_CARD_STYLES,
    badge: BASE_BADGE_STYLES,
    button: BASE_BUTTON_STYLES,
  });

  const sourceLines: SourceLine[] = [
    { text: 'import { defineStyles } from "vaporcss";', highlight: true },
    { text: "" },
    { text: "const styles = defineStyles({", highlight: true },
    { text: "  card: {", highlight: true },
    { text: '    padding: "20px",', highlight: true },
    { text: '    borderRadius: "12px",', highlight: true },
    { text: '    backgroundColor: "#171717",', highlight: true },
    { text: '    border: "1px solid #262626",', highlight: true },
    { text: '    color: "#f3f4f6",', highlight: true },
    { text: "  },", highlight: true },
    { text: "  badge: {", highlight: true },
    { text: '    display: "inline-flex",', highlight: true },
    { text: '    alignItems: "center",', highlight: true },
    { text: '    gap: "6px",', highlight: true },
    { text: '    fontSize: "12px",', highlight: true },
    { text: "    fontWeight: 600,", highlight: true },
    { text: '    color: "#38bdf8",', highlight: true },
    { text: "  },", highlight: true },
    { text: "  button: {", highlight: true },
    { text: '    marginTop: "14px",', highlight: true },
    { text: '    padding: "8px 16px",', highlight: true },
    { text: '    borderRadius: "8px",', highlight: true },
    { text: '    backgroundColor: "#38bdf8",', highlight: true },
    { text: '    color: "#0f172a",', highlight: true },
    { text: "    fontWeight: 600,", highlight: true },
    { text: '    border: "none",', highlight: true },
    { text: '    cursor: "pointer",', highlight: true },
    { text: "  },", highlight: true },
    { text: "});", highlight: true },
  ];

  const jsOutput = `// Compiled output (zero runtime)\n${formatClassMapJs(compiled.classMap)}`;

  return {
    id: "atomic",
    stepNumber: 1,
    label: "Atomic Styles",
    featureTag: "defineStyles",
    sourceLines,
    jsOutput,
    cssOutput: compiled.cssOutput,
    classMap: compiled.classMap,
    ruleCount: compiled.ruleCount,
    hasThemedOverride: false,
    hasPulseDot: false,
    simulateHover: false,
  };
}

function buildPseudoScene(): IntroScene {
  const compiled = compileSceneStyles({
    card: BASE_CARD_STYLES,
    badge: BASE_BADGE_STYLES,
    button: {
      ...BASE_BUTTON_STYLES,
      "&:hover": {
        backgroundColor: "#7dd3fc",
        transform: "translateY(-1px)",
      },
      "&:active": {
        transform: "scale(0.97)",
      },
    },
  });

  const sourceLines: SourceLine[] = [
    { text: 'import { defineStyles } from "vaporcss";' },
    { text: "" },
    { text: "const styles = defineStyles({" },
    { text: "  card: {" },
    { text: '    padding: "20px",' },
    { text: '    borderRadius: "12px",' },
    { text: '    backgroundColor: "#171717",' },
    { text: '    border: "1px solid #262626",' },
    { text: '    color: "#f3f4f6",' },
    { text: "  }," },
    { text: "  badge: {" },
    { text: '    display: "inline-flex",' },
    { text: '    alignItems: "center",' },
    { text: '    gap: "6px",' },
    { text: '    fontSize: "12px",' },
    { text: "    fontWeight: 600," },
    { text: '    color: "#38bdf8",' },
    { text: "  }," },
    { text: "  button: {" },
    { text: '    marginTop: "14px",' },
    { text: '    padding: "8px 16px",' },
    { text: '    borderRadius: "8px",' },
    { text: '    backgroundColor: "#38bdf8",' },
    { text: '    color: "#0f172a",' },
    { text: "    fontWeight: 600," },
    { text: '    border: "none",' },
    { text: '    cursor: "pointer",' },
    { text: '    "&:hover": {', highlight: true },
    { text: '      backgroundColor: "#7dd3fc",', highlight: true },
    { text: '      transform: "translateY(-1px)",', highlight: true },
    { text: "    },", highlight: true },
    { text: '    "&:active": {', highlight: true },
    { text: '      transform: "scale(0.97)",', highlight: true },
    { text: "    },", highlight: true },
    { text: "  }," },
    { text: "});" },
  ];

  const jsOutput = `// Pseudo-classes compile to atomic classes\n${formatClassMapJs(compiled.classMap)}`;

  return {
    id: "pseudo",
    stepNumber: 2,
    label: "Pseudo-Classes",
    featureTag: "&:hover / &:active",
    sourceLines,
    jsOutput,
    cssOutput: compiled.cssOutput,
    classMap: compiled.classMap,
    ruleCount: compiled.ruleCount,
    hasThemedOverride: false,
    hasPulseDot: false,
    simulateHover: true,
  };
}

function buildVariablesScene(): IntroScene {
  const accentVar = CssVariable.create({
    name: "accent",
    scopeKey: "intro",
    fallbacks: ["#38bdf8"],
  });
  const accentExpr = accentVar.toVarExpression();

  const compiled = compileSceneStyles({
    card: BASE_CARD_STYLES,
    themed: {
      [accentExpr]: "#a78bfa",
    },
    badge: {
      ...BASE_BADGE_STYLES,
      color: accentExpr,
    },
    button: {
      ...BASE_BUTTON_STYLES,
      backgroundColor: accentExpr,
      "&:hover": {
        backgroundColor: "#c4b5fd",
        transform: "translateY(-1px)",
      },
      "&:active": {
        transform: "scale(0.97)",
      },
    },
  });

  const sourceLines: SourceLine[] = [
    {
      text: 'import { defineStyles, defineVar } from "vaporcss";',
      highlight: true,
    },
    { text: "" },
    { text: 'const accent = defineVar("#38bdf8");', highlight: true },
    { text: "" },
    { text: "const styles = defineStyles({" },
    { text: "  card: {" },
    { text: '    padding: "20px",' },
    { text: '    borderRadius: "12px",' },
    { text: '    backgroundColor: "#171717",' },
    { text: '    border: "1px solid #262626",' },
    { text: '    color: "#f3f4f6",' },
    { text: "  }," },
    { text: "  themed: {", highlight: true },
    { text: '    [accent]: "#a78bfa",', highlight: true },
    { text: "  },", highlight: true },
    { text: "  badge: {" },
    { text: '    display: "inline-flex",' },
    { text: '    alignItems: "center",' },
    { text: '    gap: "6px",' },
    { text: '    fontSize: "12px",' },
    { text: "    fontWeight: 600," },
    { text: "    color: accent,", highlight: true },
    { text: "  }," },
    { text: "  button: {" },
    { text: '    marginTop: "14px",' },
    { text: '    padding: "8px 16px",' },
    { text: '    borderRadius: "8px",' },
    { text: "    backgroundColor: accent,", highlight: true },
    { text: '    color: "#0f172a",' },
    { text: "    fontWeight: 600," },
    { text: '    border: "none",' },
    { text: '    cursor: "pointer",' },
    { text: '    "&:hover": {' },
    { text: '      backgroundColor: "#c4b5fd",' },
    { text: '      transform: "translateY(-1px)",' },
    { text: "    }," },
    { text: '    "&:active": {' },
    { text: '      transform: "scale(0.97)",' },
    { text: "    }," },
    { text: "  }," },
    { text: "});" },
  ];

  const jsOutput = `// defineVar compiles to a scoped CSS var()\nconst accent = "${accentExpr}";\n\n${formatClassMapJs(compiled.classMap)}`;

  return {
    id: "variables",
    stepNumber: 3,
    label: "Scoped Variables",
    featureTag: "defineVar",
    sourceLines,
    jsOutput,
    cssOutput: compiled.cssOutput,
    classMap: compiled.classMap,
    ruleCount: compiled.ruleCount,
    hasThemedOverride: true,
    hasPulseDot: false,
    simulateHover: false,
  };
}

function buildKeyframesScene(): IntroScene {
  const accentVar = CssVariable.create({
    name: "accent",
    scopeKey: "intro",
    fallbacks: ["#38bdf8"],
  });
  const accentExpr = accentVar.toVarExpression();

  const pulseFrames = {
    "0%, 100%": { opacity: 1, transform: "scale(1)" },
    "50%": { opacity: 0.45, transform: "scale(1.4)" },
  };

  const precompiledKeyframes = new KeyframesCompiler().compile(pulseFrames);

  const compiled = compileSceneStyles(
    {
      card: BASE_CARD_STYLES,
      themed: {
        [accentExpr]: "#a78bfa",
      },
      badge: {
        ...BASE_BADGE_STYLES,
        color: accentExpr,
      },
      dot: {
        width: "8px",
        height: "8px",
        borderRadius: "9999px",
        backgroundColor: accentExpr,
        animation: `${precompiledKeyframes.animationName} 1.6s ease-in-out infinite`,
      },
      button: {
        ...BASE_BUTTON_STYLES,
        backgroundColor: accentExpr,
        "&:hover": {
          backgroundColor: "#c4b5fd",
          transform: "translateY(-1px)",
        },
        "&:active": {
          transform: "scale(0.97)",
        },
      },
    },
    pulseFrames
  );

  const sourceLines: SourceLine[] = [
    {
      text: 'import { defineKeyframes, defineStyles, defineVar } from "vaporcss";',
      highlight: true,
    },
    { text: "" },
    { text: 'const accent = defineVar("#38bdf8");' },
    { text: "" },
    { text: "const pulse = defineKeyframes({", highlight: true },
    {
      text: '  "0%, 100%": { opacity: 1, transform: "scale(1)" },',
      highlight: true,
    },
    {
      text: '  "50%": { opacity: 0.45, transform: "scale(1.4)" },',
      highlight: true,
    },
    { text: "});", highlight: true },
    { text: "" },
    { text: "const styles = defineStyles({" },
    { text: "  card: { /* ... */ }," },
    { text: '  themed: { [accent]: "#a78bfa" },' },
    { text: "  badge: { /* ... */ color: accent }," },
    { text: "  dot: {", highlight: true },
    { text: '    width: "8px",', highlight: true },
    { text: '    height: "8px",', highlight: true },
    { text: '    borderRadius: "9999px",', highlight: true },
    { text: "    backgroundColor: accent,", highlight: true },
    {
      text: "    animation: `${pulse} 1.6s ease-in-out infinite`,",
      highlight: true,
    },
    { text: "  },", highlight: true },
    { text: "  button: { /* ... */ backgroundColor: accent }," },
    { text: "});" },
  ];

  const animationName = compiled.animationName ?? precompiledKeyframes.animationName;
  const jsOutput = `// defineKeyframes compiles to a scoped name\nconst accent = "${accentExpr}";\nconst pulse = "${animationName}";\n\n${formatClassMapJs(compiled.classMap)}`;

  return {
    id: "keyframes",
    stepNumber: 4,
    label: "Keyframes",
    featureTag: "defineKeyframes",
    sourceLines,
    jsOutput,
    cssOutput: compiled.cssOutput,
    classMap: compiled.classMap,
    ruleCount: compiled.ruleCount,
    hasThemedOverride: true,
    hasPulseDot: true,
    simulateHover: false,
  };
}

export const INTRO_SCENES: IntroScene[] = [
  buildAtomicScene(),
  buildPseudoScene(),
  buildVariablesScene(),
  buildKeyframesScene(),
];
