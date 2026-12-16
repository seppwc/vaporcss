export interface CssPostProcessor {
  process(css: string, filename?: string): string;
}
