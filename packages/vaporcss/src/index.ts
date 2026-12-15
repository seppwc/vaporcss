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

export function defineStyles<C extends string>(
  _styles: VaporStyles<C>
): Record<C, string> {
  throw Error("defineStyles: Should not be called at runtime");
}

export function defineVar(
  _fallback: string | number | string[] | number[] | undefined
): string {
  throw Error("defineVar: Should not be called at runtime");
}

export type Theme = Record<string, never>;

export function defineTheme(): Theme {
  throw Error("defineTheme: Should not be called at runtime");
}

export const theme = {} satisfies Theme;
