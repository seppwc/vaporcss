import {
  CssVariable,
  GlobalStyleCompiler,
  KeyframesCompiler,
  StyleCompiler,
  Stylesheet,
  ThemeCompiler,
  type GlobalStylesInput,
  type KeyframesInput,
  type StyleDeclarations,
  type ThemeInput,
} from "@vaporcss/core";

export interface VaporRuntime {
  vaporModule: {
    defineStyles: (styles: Record<string, StyleDeclarations>) => Record<string, string>;
    defineKeyframes: (keyframes: KeyframesInput) => string;
    defineGlobalStyles: (styles: GlobalStylesInput) => void;
    defineVar: (fallback?: string | number | Array<string | number>) => string;
    defineTheme: (themeInput?: ThemeInput) => Record<string, unknown>;
    theme: Record<string, never>;
  };
  getCss: () => string;
  getRuleCount: () => number;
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

export function createVaporRuntime(): VaporRuntime {
  const stylesheet = new Stylesheet();
  const styleCompiler = new StyleCompiler();
  const keyframesCompiler = new KeyframesCompiler();
  const globalStyleCompiler = new GlobalStyleCompiler();
  const themeCompiler = new ThemeCompiler();
  let varIndex = 0;

  const vaporModule: VaporRuntime["vaporModule"] = {
    defineStyles(styles: Record<string, StyleDeclarations>) {
      const normalized = normalizeStyleKeys(
        styles as Record<string, unknown>
      ) as Record<string, StyleDeclarations>;
      const { classMap, rules } = styleCompiler.compile(normalized);
      stylesheet.addRules(rules);
      return classMap;
    },

    defineKeyframes(keyframes: KeyframesInput) {
      const { animationName, rules } = keyframesCompiler.compile(keyframes);
      stylesheet.addRules(rules);
      return animationName;
    },

    defineGlobalStyles(styles: GlobalStylesInput) {
      const { rules } = globalStyleCompiler.compile(styles);
      stylesheet.addRules(rules);
    },

    defineVar(fallback?: string | number | Array<string | number>) {
      varIndex += 1;
      const fallbacks =
        fallback === undefined
          ? []
          : Array.isArray(fallback)
            ? fallback
            : [fallback];

      const variable = CssVariable.create({
        name: `var-${varIndex}`,
        scopeKey: "playground",
        fallbacks,
      });

      return variable.toVarExpression();
    },

    defineTheme(themeInput: ThemeInput = {}) {
      const { themeObject, rules } = themeCompiler.compile(themeInput);
      stylesheet.addRules(rules);
      return themeObject;
    },

    theme: {},
  };

  return {
    vaporModule,
    getCss: () => stylesheet.compile(),
    getRuleCount: () => stylesheet.getRules().length,
  };
}
