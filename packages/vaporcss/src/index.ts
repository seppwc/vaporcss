import type * as CSS from "csstype";

type VaporPropertyBase =
  | CSS.Properties
  | CSS.PropertiesHyphen
  | CSS.PropertiesFallback
  | Record<`--${string}`, string | number | string[] | number[] | undefined>;

type VaporProperty =
  | VaporPropertyBase
  | { [P in CSS.SimplePseudos]?: VaporPropertyBase }
  | { [A in CSS.AdvancedPseudos]?: VaporPropertyBase }
  | Record<`&${string}`, VaporPropertyBase>

type VaporStyles<C extends string> = Record<C, VaporProperty>;

export function defineStyles<C extends string>(
  styles: VaporStyles<C>
): Record<C, string> {
  throw Error("defineStyles: Should not be called at runtime");
}

export function defineVar(
  fallback: string | number | string[] | number[] | undefined
) {
  throw Error("defineVar: Should not be called at runtime");
}

export type Theme = {};

export function defineTheme() {
  throw Error("defineTheme: Should not be called at runtime");
}

export const theme = {} satisfies Theme;


