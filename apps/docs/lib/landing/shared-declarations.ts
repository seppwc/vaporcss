import {
  StyleCompiler,
  Stylesheet,
  type StyleDeclarations,
} from "@vaporcss/core";

export const COMPONENT_STYLES = {
  Card: {
    display: "grid",
    gap: "12px",
    padding: "16px",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#0f172a",
  },
  Button: {
    display: "grid",
    padding: "16px",
    borderRadius: "8px",
    background: "#1d4ed8",
    color: "#ffffff",
    cursor: "pointer",
  },
  Alert: {
    display: "grid",
    gap: "12px",
    padding: "16px",
    borderRadius: "8px",
    background: "#fef2f2",
    color: "#0f172a",
  },
  Field: {
    display: "grid",
    gap: "12px",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#0f172a",
    cursor: "text",
  },
  Menu: {
    display: "grid",
    gap: "12px",
    padding: "16px",
    borderRadius: "8px",
    background: "#ffffff",
    cursor: "pointer",
  },
} satisfies Record<string, StyleDeclarations>;

export type ComponentName = keyof typeof COMPONENT_STYLES;

export const COMPONENT_NAMES = Object.keys(COMPONENT_STYLES) as ComponentName[];

export interface DeclarationUse {
  readonly className: string;
  readonly text: string;
  readonly isReused: boolean;
}

export interface ComponentUse {
  readonly name: ComponentName;
  readonly declarations: readonly DeclarationUse[];
}

export interface SharingReport {
  readonly components: readonly ComponentUse[];
  readonly writtenCount: number;
  readonly ruleCount: number;
}

/** Compiles the named components with the real compiler and marks shared rules. */
export function reportSharing(names: readonly ComponentName[]): SharingReport {
  const stylesheet = new Stylesheet();
  const compiler = new StyleCompiler();
  const seenClassNames = new Set<string>();

  const components = names.map((name) => {
    const declarations = Object.entries(COMPONENT_STYLES[name]).map(
      ([property, value]) => {
        const { classMap, rules } = compiler.compile({
          declaration: { [property]: value },
        });
        stylesheet.addRules(rules);
        const className = classMap.declaration;
        const isReused = seenClassNames.has(className);
        seenClassNames.add(className);
        return { className, text: `${property}: ${value}`, isReused };
      },
    );
    return { name, declarations };
  });

  return {
    components,
    writtenCount: components.reduce(
      (total, { declarations }) => total + declarations.length,
      0,
    ),
    ruleCount: stylesheet.getRules().length,
  };
}
