import type * as CSS from "csstype";

/** The name of a CSS variable, as used to assign a value to it. */
type CssVariableName = `--${string}`;

/** A reference to a CSS variable, which can stand in for any value. */
export type CssVariableReference = `var(${CssVariableName})`;

type DeclarationValue<T> =
  T | CssVariableReference | readonly (NonNullable<T> | CssVariableReference)[];

type Declarations<T> = { [P in keyof T]: DeclarationValue<T[P]> };

type CustomPropertyValue =
  string | number | readonly (string | number)[] | undefined;

type CssProperties = Declarations<CSS.Properties> &
  Declarations<CSS.PropertiesHyphen>;

export interface Theme {}

type ThemeBreakpoints = Theme extends { breakpoints: infer B }
  ? keyof B & string
  : never;

type ThemeContainers = Theme extends { containers: infer C }
  ? keyof C & string
  : never;

export type ThemeQueryAliases = ThemeBreakpoints | ThemeContainers;

type QueryAliasKeys<Q extends string> = [Q] extends [never]
  ? never
  : Q | `@${Q}`;

// One combined type instead of a union: a union accepts an object that fits any
// member, and TypeScript before 5.9 narrows it by properties with fixed values.
type VaporProperty<Q extends string = ThemeQueryAliases> = CssProperties & {
  [P in CSS.Pseudos | QueryAliasKeys<Q>]?: VaporProperty<Q>;
} & {
  // An object with a computed key, such as `[variable]: "red"`, has one index
  // signature for all its values, so every pattern accepts both kinds.
  [
    customPropertyOrSelector:
      CssVariableName | `:${string}` | `@${string}` | `${string}&${string}`
  ]: CustomPropertyValue | VaporProperty<Q>;
};

type VaporStyles<
  C extends string,
  Q extends string = ThemeQueryAliases,
> = Record<C, VaporProperty<Q>>;

export type VaporKeyframes = Record<
  string,
  CssProperties & { [customProperty: CssVariableName]: CustomPropertyValue }
>;

type AtRuleDescriptors = CSS.AtRule.CounterStyle &
  CSS.AtRule.CounterStyleHyphen &
  CSS.AtRule.FontFace &
  CSS.AtRule.FontFaceHyphen &
  CSS.AtRule.FontPaletteValues &
  CSS.AtRule.FontPaletteValuesHyphen &
  CSS.AtRule.Page &
  CSS.AtRule.PageHyphen &
  CSS.AtRule.Property &
  CSS.AtRule.PropertyHyphen &
  CSS.AtRule.ViewTransition;

type GlobalDeclarations = VaporProperty &
  Declarations<
    Omit<AtRuleDescriptors, keyof CSS.Properties | keyof CSS.PropertiesHyphen>
  >;

export type GlobalStyles = {
  [selectorOrAtRule: string]:
    GlobalDeclarations | GlobalDeclarations[] | GlobalStyles | undefined;
};

export function defineGlobalStyles(_styles: GlobalStyles): void {
  throw Error("defineGlobalStyles: Should not be called at runtime");
}

export function defineStyles<C extends string>(
  _styles: VaporStyles<C>
): Record<C, string> {
  throw Error("defineStyles: Should not be called at runtime");
}

export function defineKeyframes(_keyframes: VaporKeyframes): string {
  throw Error("defineKeyframes: Should not be called at runtime");
}

export function defineVar(
  _fallback: string | number | string[] | number[] | undefined
): CssVariableReference {
  throw Error("defineVar: Should not be called at runtime");
}

export type ThemeTokenValue = string | number;

export interface ThemeVariables {
  [key: string]: ThemeTokenValue | ThemeVariables;
}

export type ThemeVariableRefs<
  T extends ThemeVariables,
  Ref extends string = CssVariableReference,
> = {
  [K in keyof T]: T[K] extends ThemeVariables
    ? ThemeVariableRefs<T[K], Ref>
    : Ref;
};

export interface ThemeDefinition<
  V extends ThemeVariables = ThemeVariables,
  C extends string = string,
  B extends string = string,
  K extends string = string,
  BP extends string = string,
  CT extends string = string,
> {
  variables?: V;
  breakpoints?: Record<BP, string>;
  containers?: Record<CT, string>;
  composition?: VaporStyles<C, ThemeQueryAliases | NoInfer<BP> | NoInfer<CT>>;
  block?: VaporStyles<B, ThemeQueryAliases | NoInfer<BP> | NoInfer<CT>>;
  keyframes?: Record<K, VaporKeyframes>;
}

export type CompiledTheme<
  V extends ThemeVariables = ThemeVariables,
  C extends string = never,
  B extends string = never,
  K extends string = never,
  BP extends string = never,
  CT extends string = never,
> = ThemeVariableRefs<V> & {
  variables: ThemeVariableRefs<V, CssVariableName>;
  breakpoints: Record<BP, string>;
  containers: Record<CT, string>;
  composition: Record<C, string>;
  block: Record<B, string>;
  keyframes: Record<K, string>;
};

export function defineTheme<
  V extends ThemeVariables = Record<string, never>,
  C extends string = never,
  B extends string = never,
  K extends string = never,
  BP extends string = never,
  CT extends string = never,
>(_theme?: ThemeDefinition<V, C, B, K, BP, CT>): CompiledTheme<V, C, B, K, BP, CT> {
  throw Error("defineTheme: Should not be called at runtime");
}

export type VariantDefinitions = Record<string, Record<string, VaporProperty>>;

type StringToBoolean<T> = T extends "true" | "false" ? boolean : T;

export type VariantSelection<V extends VariantDefinitions> = {
  [K in keyof V]?: StringToBoolean<keyof V[K]>;
};

export type CompoundVariantSelection<V extends VariantDefinitions> = {
  [K in keyof V]?:
    | StringToBoolean<keyof V[K]>
    | Array<StringToBoolean<keyof V[K]>>;
};

export interface CompoundVariant<V extends VariantDefinitions> {
  variants: CompoundVariantSelection<V>;
  style: VaporProperty;
}

export interface VariantConfig<
  V extends VariantDefinitions = VariantDefinitions,
> {
  base?: VaporProperty;
  // Mapping over V infers it and still reports misspelled properties, which
  // plain `V` would accept as part of the inferred type.
  variants?: {
    [Group in keyof V]: V[Group] & {
      [Option in keyof V[Group]]: VaporProperty;
    };
  };
  compoundVariants?: Array<CompoundVariant<NoInfer<V>>>;
  defaultVariants?: VariantSelection<NoInfer<V>>;
}

export type VariantFunction<V extends VariantDefinitions> = (
  options?: VariantSelection<V>
) => string;

export type VariantProps<T extends (options?: never) => string> = T extends (
  options?: infer Options
) => string
  ? NonNullable<Options>
  : never;

export function defineVariant<
  V extends VariantDefinitions = Record<string, never>,
>(_config: VariantConfig<V>): VariantFunction<V> {
  throw Error("defineVariant: Should not be called at runtime");
}

export const theme = {} satisfies Theme;
