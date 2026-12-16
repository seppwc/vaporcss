import {
  createSystem,
  createVirtualTypeScriptEnvironment,
  type VirtualTypeScriptEnvironment,
} from "@typescript/vfs";
import ts from "typescript";
import { FRAMEWORK_TEMPLATES, type PlaygroundFramework } from "./templates";

const PLAYGROUND_LIB_DTS = `
interface SymbolConstructor {
  readonly iterator: unique symbol;
}
declare const Symbol: SymbolConstructor;
interface IterableIterator<T> {
  next(): { value: T; done: false } | { value: undefined; done: true };
  [Symbol.iterator](): IterableIterator<T>;
}
interface Array<T> {
  length: number;
  [Symbol.iterator](): IterableIterator<T>;
  map<U>(callbackfn: (value: T, index: number, array: T[]) => U): U[];
  filter(predicate: (value: T, index: number, array: T[]) => unknown): T[];
  find(predicate: (value: T, index: number, array: T[]) => unknown): T | undefined;
  forEach(callbackfn: (value: T, index: number, array: T[]) => void): void;
  join(separator?: string): string;
  push(...items: T[]): number;
}
interface ReadonlyArray<T> {
  readonly length: number;
  map<U>(callbackfn: (value: T, index: number, array: readonly T[]) => U): U[];
  join(separator?: string): string;
}
interface String {
  length: number;
  trim(): string;
  split(separator: string | RegExp): string[];
  includes(searchString: string): boolean;
}
interface Number {
  toString(radix?: number): string;
  toFixed(fractionDigits?: number): string;
}
interface Boolean {}
interface Function {}
interface CallableFunction extends Function {}
interface NewableFunction extends Function {}
interface IArguments {
  length: number;
  [index: number]: any;
}
interface TemplateStringsArray extends ReadonlyArray<string> {
  readonly raw: readonly string[];
}
interface Object {}
interface RegExp {}
interface Promise<T> {
  then<TResult1 = T>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null): Promise<TResult1>;
  catch<TResult = never>(onrejected?: ((reason: unknown) => TResult | PromiseLike<TResult>) | null): Promise<T | TResult>;
}
type PromiseLike<T> = { then<TResult1 = T>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null): PromiseLike<TResult1>; };
type Record<K extends keyof any, T> = { [P in K]: T };
type Partial<T> = { [P in keyof T]?: T[P] };
type Readonly<T> = { readonly [P in keyof T]: T[P] };

interface Event {
  preventDefault(): void;
  stopPropagation(): void;
  target: EventTarget | null;
}
interface EventTarget {
  addEventListener(type: string, listener: (event: any) => void): void;
}
interface Element extends EventTarget {
  innerHTML: string;
  textContent: string | null;
  className: string;
  querySelector<E extends Element = Element>(selectors: string): E | null;
  querySelectorAll<E extends Element = Element>(selectors: string): E[];
}
interface HTMLElement extends Element {
  style: Record<string, string>;
  focus(): void;
  click(): void;
}
interface HTMLButtonElement extends HTMLElement {
  disabled: boolean;
}
interface HTMLInputElement extends HTMLElement {
  value: string;
  disabled: boolean;
}
declare const document: {
  querySelector<E extends Element = Element>(selectors: string): E | null;
  createElement<K extends keyof HTMLElementTagNameMap>(tagName: K): HTMLElementTagNameMap[K];
  createElement(tagName: string): HTMLElement;
};
interface HTMLElementTagNameMap {
  div: HTMLElement;
  span: HTMLElement;
  button: HTMLButtonElement;
  input: HTMLInputElement;
  p: HTMLElement;
  h1: HTMLElement;
  h2: HTMLElement;
  h3: HTMLElement;
}
declare const console: {
  log(...data: unknown[]): void;
  warn(...data: unknown[]): void;
  error(...data: unknown[]): void;
};
declare function setTimeout(handler: () => void, timeout?: number): number;
declare function clearTimeout(id?: number): void;

declare namespace JSX {
  interface Element {}
  interface IntrinsicElements {
    [elemName: string]: {
      className?: string;
      style?: Record<string, string | number>;
      children?: any;
      onClick?: (event: any) => void;
      onChange?: (event: any) => void;
      type?: string;
      disabled?: boolean;
      id?: string;
      [prop: string]: any;
    };
  }
}
`;

const VAPORCSS_AMBIENT_DTS = `
declare module "vaporcss" {
  export interface VaporCssProperties {
    alignItems?: string;
    animation?: string;
    animationDuration?: string;
    animationName?: string;
    background?: string;
    backgroundColor?: string;
    border?: string;
    borderColor?: string;
    borderRadius?: string | number;
    bottom?: string | number;
    boxShadow?: string;
    boxSizing?: string;
    color?: string;
    cursor?: string;
    display?: string | string[];
    flex?: string | number;
    flexDirection?: string;
    fontFamily?: string;
    fontSize?: string | number;
    fontWeight?: string | number;
    gap?: string | number;
    gridTemplateColumns?: string;
    height?: string | number;
    justifyContent?: string;
    left?: string | number;
    lineHeight?: string | number;
    margin?: string | number;
    marginBottom?: string | number;
    marginLeft?: string | number;
    marginRight?: string | number;
    marginTop?: string | number;
    maxWidth?: string | number;
    minHeight?: string | number;
    minWidth?: string | number;
    opacity?: string | number;
    overflow?: string;
    padding?: string | number;
    paddingBottom?: string | number;
    paddingLeft?: string | number;
    paddingRight?: string | number;
    paddingTop?: string | number;
    position?: string;
    right?: string | number;
    textAlign?: string;
    textDecoration?: string;
    top?: string | number;
    transform?: string;
    transition?: string;
    width?: string | number;
    zIndex?: string | number;
    "&:hover"?: VaporProperty;
    "&:active"?: VaporProperty;
    "&:focus"?: VaporProperty;
    "&:focus-visible"?: VaporProperty;
    "&::before"?: VaporProperty;
    "&::after"?: VaporProperty;
    [property: string]: string | number | Array<string | number> | VaporProperty | undefined;
  }

  export type VaporProperty = VaporCssProperties;
  export type VaporStyles<C extends string> = Record<C, VaporProperty>;
  export type VaporKeyframes = Record<string, VaporCssProperties>;
  export type GlobalStyles = Record<string, VaporProperty | VaporProperty[]>;

  export function defineStyles<C extends string>(styles: VaporStyles<C>): Record<C, string>;
  export function defineKeyframes(keyframes: VaporKeyframes): string;
  export function defineGlobalStyles(styles: GlobalStyles): void;
  export function defineVar(fallback?: string | number | Array<string | number>): string;

  export interface ThemeVariables {
    [key: string]: string | number | ThemeVariables;
  }
  export type ThemeVariableRefs<T extends ThemeVariables> = {
    [K in keyof T]: T[K] extends ThemeVariables ? ThemeVariableRefs<T[K]> : string;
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
  export function defineTheme<
    V extends ThemeVariables = Record<string, never>,
    C extends string = never,
    B extends string = never,
    K extends string = never,
  >(theme?: ThemeDefinition<V, C, B, K>): CompiledTheme<V, C, B, K>;
}

declare module "react" {
  export type ReactNode = string | number | boolean | null | undefined | JSX.Element | ReactNode[];
  export type FC<P = {}> = (props: P) => ReactNode;
  export function useState<S>(initialState: S | (() => S)): [S, (value: S | ((prev: S) => S)) => void];
  export function useEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void;
  export function useMemo<T>(factory: () => T, deps: readonly unknown[]): T;
  export function useCallback<T extends (...args: any[]) => any>(callback: T, deps: readonly unknown[]): T;
  export function useRef<T>(initialValue: T): { current: T };
}
`;

let cachedEnv: VirtualTypeScriptEnvironment | null = null;

export function getTypeScriptEnv(): VirtualTypeScriptEnvironment {
  if (cachedEnv) {
    return cachedEnv;
  }

  const fsMap = new Map<string, string>();
  fsMap.set("/lib.d.ts", PLAYGROUND_LIB_DTS);
  fsMap.set("/vaporcss.d.ts", VAPORCSS_AMBIENT_DTS);
  fsMap.set("/App.tsx", FRAMEWORK_TEMPLATES.react.code);
  fsMap.set("/index.ts", FRAMEWORK_TEMPLATES.ts.code);

  const system = createSystem(fsMap);
  const compilerOptions: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    jsx: ts.JsxEmit.Preserve,
    strict: true,
    noLib: true,
    skipLibCheck: true,
    allowJs: true,
  };

  cachedEnv = createVirtualTypeScriptEnvironment(
    system,
    ["/lib.d.ts", "/vaporcss.d.ts", "/App.tsx", "/index.ts"],
    ts,
    compilerOptions
  );

  return cachedEnv;
}

export function getTsFilePath(framework: PlaygroundFramework): string | null {
  if (framework === "react") return "/App.tsx";
  if (framework === "ts") return "/index.ts";
  return null;
}
