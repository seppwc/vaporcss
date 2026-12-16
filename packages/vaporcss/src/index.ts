import type * as CSS from "csstype";

type VaporPropertyBase =
  | CSS.Properties
  | CSS.PropertiesHyphen
  | CSS.PropertiesFallback
  | Record<`--${string}`, string | number | string[] | number[] | undefined>;

type VaporProperty =
  | VaporPropertyBase
  | { [P in CSS.SimplePseudos]?: VaporProperty }
  | { [A in CSS.AdvancedPseudos]?: VaporProperty }
  | { [key: `&${string}`]: VaporProperty }
  | { [key: `@${string}`]: VaporProperty };

type VaporStyles<C extends string> = Record<C, VaporProperty>;

export type VaporKeyframes = Record<string, VaporPropertyBase>;

export type GlobalStyles = {
  "@font-face"?: VaporPropertyBase | VaporPropertyBase[];
  [selectorOrAtRule: string]:
    | VaporProperty
    | GlobalStyles
    | VaporPropertyBase[]
    | undefined;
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
): string {
  throw Error("defineVar: Should not be called at runtime");
}

export type ThemeTokenValue = string | number;

export interface ThemeVariables {
  [key: string]: ThemeTokenValue | ThemeVariables;
}

export type ThemeVariableRefs<T extends ThemeVariables> = {
  [K in keyof T]: T[K] extends ThemeVariables
    ? ThemeVariableRefs<T[K]>
    : string;
};

export interface ThemeDefinition<
  V extends ThemeVariables = ThemeVariables,
  C extends string = string,
  B extends string = string,
  K extends string = string,
> {
  variables?: V;
  composition?: VaporStyles<C>;
  block?: VaporStyles<B>;
  keyframes?: Record<K, VaporKeyframes>;
}

export type CompiledTheme<
  V extends ThemeVariables = ThemeVariables,
  C extends string = never,
  B extends string = never,
  K extends string = never,
> = ThemeVariableRefs<V> & {
  variables: ThemeVariableRefs<V>;
  composition: Record<C, string>;
  block: Record<B, string>;
  keyframes: Record<K, string>;
};

export type Theme = Record<string, never>;

export function defineTheme<
  V extends ThemeVariables = Record<string, never>,
  C extends string = never,
  B extends string = never,
  K extends string = never,
>(_theme?: ThemeDefinition<V, C, B, K>): CompiledTheme<V, C, B, K> {
  throw Error("defineTheme: Should not be called at runtime");
}

export const theme = {} satisfies Theme;
