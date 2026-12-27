import { describe, expectTypeOf, it } from "vitest";
import {
  defineGlobalStyles,
  defineKeyframes,
  defineStyles,
  defineTheme,
  defineVar,
  defineVariant,
  type VariantProps,
} from "./index";

const uiTheme = defineTheme({
  variables: { colors: { primary: "indigo" }, align: "center" },
});

describe("defineStyles types", () => {
  it("rejects a misspelled property", () => {
    // @ts-expect-error "colr" is not a CSS property
    defineStyles({ root: { colr: "red" } });
  });

  it("rejects a misspelled property next to a valid one", () => {
    // @ts-expect-error "colr" is not a CSS property
    defineStyles({ root: { display: "flex", colr: "red" } });
  });

  it("rejects a value that the property does not accept", () => {
    // @ts-expect-error color takes no boolean
    defineStyles({ root: { color: true } });
    // @ts-expect-error "colunm" is not a flex direction
    defineStyles({ root: { flexDirection: "colunm" } });
  });

  it("rejects mistakes in nested blocks", () => {
    // @ts-expect-error "colr" is not a CSS property
    defineStyles({ root: { ":hover": { colr: "red" } } });
    // @ts-expect-error "colr" is not a CSS property
    defineStyles({ root: { "@media print": { colr: "red" } } });
    // @ts-expect-error "colr" is not a CSS property
    defineStyles({ root: { "& > p": { colr: "red" } } });
  });

  it("rejects a query alias that the theme does not define", () => {
    // @ts-expect-error "xxl" is not a breakpoint
    defineStyles({ root: { xxl: { color: "red" } } });
  });

  it("accepts camel-case, hyphenated and custom properties", () => {
    defineStyles({
      root: {
        backgroundColor: "red",
        "text-align": "center",
        WebkitLineClamp: 2,
        "--gap": "4px",
        "--columns": 3,
      },
    });
  });

  it("accepts fallback arrays", () => {
    defineStyles({
      root: {
        display: ["-webkit-flex", "flex"],
        minHeight: ["100vh", "100dvh"],
      },
    });
  });

  it("accepts nested selectors and at-rules", () => {
    defineStyles({
      root: {
        ":hover": { color: "red", ":focus": { color: "blue" } },
        ":nth-child(2n)": { color: "red" },
        "&::before": { content: "''" },
        "& > * + *": { marginTop: "1rem" },
        ".dark &": { color: "white" },
        "@supports (display: grid)": { display: "grid" },
      },
    });
  });

  it("accepts nested blocks next to a property with a fixed set of values", () => {
    defineStyles({
      root: {
        display: "flex",
        flexDirection: "column",
        ":hover": { flexDirection: "row" },
        "@media print": { gap: "1rem" },
      },
    });
  });

  it("accepts variables and theme tokens as values and as keys", () => {
    const align = defineVar("center");

    defineStyles({
      root: {
        textAlign: align,
        flexDirection: "var(--direction)",
        alignItems: ["center", align],
        justifyContent: uiTheme.align,
        color: uiTheme.colors.primary,
        border: `1px solid ${uiTheme.colors.primary}`,
        [align]: "left",
        [uiTheme.variables.colors.primary]: "crimson",
        ":hover": { [align]: "right" },
      },
    });
  });

  it("tells the name of a theme variable from a reference to it", () => {
    // @ts-expect-error a bare variable name is not a value
    defineStyles({ root: { textAlign: uiTheme.variables.align } });
  });

  it("accepts spread constants", () => {
    const base = { display: "flex", color: "white" } as const;

    defineStyles({ root: { ...base, position: "absolute" } });
  });

  it("returns a class name for each key", () => {
    expectTypeOf(defineStyles<"root" | "title">).returns.toEqualTypeOf<
      Record<"root" | "title", string>
    >();
  });
});

describe("defineTheme types", () => {
  it("accepts its own query aliases in layers", () => {
    defineTheme({
      breakpoints: { wide: "(min-width: 1200px)" },
      composition: {
        stack: { flexDirection: "column", wide: { gap: "1rem" } },
      },
      block: {
        card: {
          position: "relative",
          "@wide": { flexDirection: "row", ":hover": { color: "red" } },
        },
      },
    });
  });

  it("rejects mistakes inside query aliases", () => {
    defineTheme({
      breakpoints: { wide: "(min-width: 1200px)" },
      // @ts-expect-error "colr" is not a CSS property
      block: { card: { wide: { colr: "red" } } },
    });
    defineTheme({
      breakpoints: { wide: "(min-width: 1200px)" },
      // @ts-expect-error "wied" is not a breakpoint
      block: { card: { wied: { color: "red" } } },
    });
  });

  it("rejects a misspelled property in layers and keyframes", () => {
    // @ts-expect-error "colr" is not a CSS property
    defineTheme({ block: { card: { colr: "red" } } });
    // @ts-expect-error "colr" is not a CSS property
    defineTheme({ composition: { card: { colr: "red" } } });
    // @ts-expect-error "opacty" is not a CSS property
    defineTheme({ keyframes: { fade: { from: { opacty: 0 } } } });
  });
});

describe("defineKeyframes types", () => {
  it("rejects a misspelled property", () => {
    // @ts-expect-error "opacty" is not a CSS property
    defineKeyframes({ from: { opacty: 0 } });
  });

  it("accepts percentage stops", () => {
    defineKeyframes({ "0%": { opacity: 0 }, "100%": { opacity: [0.9, 1] } });
  });
});

describe("defineGlobalStyles types", () => {
  it("rejects a misspelled property", () => {
    // @ts-expect-error "colr" is not a CSS property
    defineGlobalStyles({ body: { colr: "red" } });
    // @ts-expect-error "colr" is not a CSS property
    defineGlobalStyles({ "@media print": { body: { colr: "red" } } });
    // @ts-expect-error "fontFamly" is not a font-face descriptor
    defineGlobalStyles({ "@font-face": { fontFamly: "Inter" } });
  });

  it("accepts selectors, at-rules and custom properties", () => {
    defineGlobalStyles({
      ":root": { "--font": "system-ui", ":hover": { color: "red" } },
      "*, *::before": { boxSizing: "border-box" },
      a: { color: "red", "& > b": { position: "relative" } },
      "@media print": { ":root": { "--font": "serif" }, body: { margin: 0 } },
      "@layer base": {
        "@font-face": { fontFamily: "Inter", src: "url(inter.woff2)" },
        "@media print": { body: { display: "none" } },
      },
    });
  });

  it("accepts descriptors of at-rules", () => {
    defineGlobalStyles({
      "@font-face": [
        { fontFamily: "Inter", src: "url(a.woff2)", fontDisplay: "swap" },
        { fontFamily: "Inter", src: "url(b.woff2)", fontWeight: 700 },
      ],
      "@page": { size: "A4", margin: "1cm" },
      "@property --angle": {
        syntax: "'<angle>'",
        inherits: "false",
        initialValue: "0deg",
      },
      "@counter-style thumbs": {
        system: "cyclic",
        symbols: "'x'",
        suffix: " ",
      },
    });
  });
});

describe("defineVariant types", () => {
  const badge = defineVariant({
    base: {
      display: "inline-flex",
      flexDirection: "column",
      ":hover": { gap: 0 },
    },
    variants: {
      intent: { primary: { color: "white" }, neutral: { color: "black" } },
      disabled: { true: { opacity: 0.5 }, false: { opacity: 1 } },
    },
    compoundVariants: [
      {
        variants: { intent: ["primary", "neutral"], disabled: true },
        style: { cursor: "not-allowed" },
      },
    ],
    defaultVariants: { intent: "primary", disabled: false },
  });

  it("infers the variant options as props", () => {
    expectTypeOf<VariantProps<typeof badge>>().toEqualTypeOf<{
      intent?: "primary" | "neutral";
      disabled?: boolean;
    }>();
  });

  it("takes the options from variants alone", () => {
    const withDefaults = defineVariant({
      variants: { size: { sm: { gap: 0 }, md: { gap: "1px" } } },
      defaultVariants: { size: "sm" },
    });
    const withCompound = defineVariant({
      variants: { size: { sm: { gap: 0 } }, busy: { true: { opacity: 0.5 } } },
      compoundVariants: [{ variants: { size: "sm" }, style: { gap: 0 } }],
    });

    expectTypeOf<VariantProps<typeof withDefaults>>().toEqualTypeOf<{
      size?: "sm" | "md";
    }>();
    expectTypeOf<VariantProps<typeof withCompound>>().toEqualTypeOf<{
      size?: "sm";
      busy?: boolean;
    }>();
  });

  it("rejects options that do not exist", () => {
    // @ts-expect-error "danger" is not an intent
    badge({ intent: "danger" });
    // @ts-expect-error "size" is not a variant
    badge({ size: "sm" });
  });

  it("rejects a misspelled property in every style block", () => {
    // @ts-expect-error "colr" is not a CSS property
    defineVariant({ base: { colr: "red" } });
    // @ts-expect-error "colr" is not a CSS property
    defineVariant({ variants: { intent: { primary: { colr: "red" } } } });
    defineVariant({
      variants: { intent: { primary: { color: "red" } } },
      // @ts-expect-error "colr" is not a CSS property
      compoundVariants: [{ variants: {}, style: { colr: "red" } }],
    });
  });

  it("rejects unknown options in defaults and compound variants", () => {
    defineVariant({
      variants: { intent: { primary: { color: "red" } } },
      // @ts-expect-error "danger" is not an intent
      defaultVariants: { intent: "danger" },
    });
    defineVariant({
      variants: { intent: { primary: { color: "red" } } },
      // @ts-expect-error "danger" is not an intent
      compoundVariants: [{ variants: { intent: "danger" }, style: {} }],
    });
  });

  it("accepts a config without variants", () => {
    expectTypeOf(defineVariant({ base: { color: "red" } })()).toBeString();
  });
});
