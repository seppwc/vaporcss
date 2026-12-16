import { StyleRule } from "../rules/style-rule";

export interface CssDeadCodeFilterOptions {
  classPrefix?: string;
  themeVarPrefix?: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractBaseClassToken(
  ruleHash: string,
  classPrefix: string
): string {
  const rest = ruleHash.slice(classPrefix.length);
  const dashIndex = rest.indexOf("-");
  return dashIndex === -1 ? ruleHash : ruleHash.slice(0, classPrefix.length + dashIndex);
}

export class CssDeadCodeFilter {
  private readonly classPrefix: string;
  private readonly themeVarPrefix: string;
  private readonly usedTokens: Set<string>;
  private readonly hasThemeVarInSources: boolean;

  private constructor(
    classPrefix: string,
    themeVarPrefix: string,
    usedTokens: Set<string>,
    hasThemeVarInSources: boolean
  ) {
    this.classPrefix = classPrefix;
    this.themeVarPrefix = themeVarPrefix;
    this.usedTokens = usedTokens;
    this.hasThemeVarInSources = hasThemeVarInSources;
  }

  static fromSources(
    sources: readonly string[],
    options: CssDeadCodeFilterOptions = {}
  ): CssDeadCodeFilter {
    const classPrefix = options.classPrefix ?? "vpr-";
    const themeVarPrefix = options.themeVarPrefix ?? "vth-";
    const tokenPattern = new RegExp(
      `${escapeRegExp(classPrefix)}(?:k-)?[0-9a-f]+`,
      "g"
    );
    const themeVarMarker = `--${themeVarPrefix}`;

    const usedTokens = new Set<string>();
    let hasThemeVarInSources = false;

    for (const source of sources) {
      if (!source) continue;

      if (!hasThemeVarInSources && source.includes(themeVarMarker)) {
        hasThemeVarInSources = true;
      }

      const matches = source.match(tokenPattern);
      if (matches) {
        for (const match of matches) {
          usedTokens.add(match);
        }
      }
    }

    return new CssDeadCodeFilter(
      classPrefix,
      themeVarPrefix,
      usedTokens,
      hasThemeVarInSources
    );
  }

  filter(rules: Iterable<StyleRule>): StyleRule[] {
    const globalPrefix = `${this.classPrefix}global-`;
    const themePrefix = `${this.classPrefix}theme-`;
    const keyframesPrefix = `${this.classPrefix}k-`;
    const keyframePattern = new RegExp(
      `${escapeRegExp(keyframesPrefix)}[0-9a-f]+`,
      "g"
    );

    const allRules = Array.from(rules);
    const survivingNonDeferred: StyleRule[] = [];
    const deferredKeyframes: StyleRule[] = [];
    const deferredThemes: StyleRule[] = [];

    for (const rule of allRules) {
      if (rule.hash.startsWith(globalPrefix)) {
        survivingNonDeferred.push(rule);
        continue;
      }

      if (rule.hash.startsWith(themePrefix)) {
        deferredThemes.push(rule);
        continue;
      }

      if (rule.hash.startsWith(keyframesPrefix)) {
        deferredKeyframes.push(rule);
        continue;
      }

      if (!rule.hash.startsWith(this.classPrefix)) {
        survivingNonDeferred.push(rule);
        continue;
      }

      const baseToken = extractBaseClassToken(rule.hash, this.classPrefix);
      if (this.usedTokens.has(baseToken)) {
        survivingNonDeferred.push(rule);
      }
    }

    const referencedKeyframes = new Set(this.usedTokens);
    let hasThemeVarInCss = this.hasThemeVarInSources;
    const themeVarMarker = `--${this.themeVarPrefix}`;

    for (const rule of survivingNonDeferred) {
      const css = rule.toCss();
      if (!hasThemeVarInCss && css.includes(themeVarMarker)) {
        hasThemeVarInCss = true;
      }
      const matches = css.match(keyframePattern);
      if (matches) {
        for (const match of matches) {
          referencedKeyframes.add(match);
        }
      }
    }

    const survivingKeyframes = deferredKeyframes.filter((rule) =>
      referencedKeyframes.has(rule.hash)
    );
    const survivingThemes = hasThemeVarInCss ? deferredThemes : [];

    return [
      ...survivingThemes,
      ...survivingKeyframes,
      ...survivingNonDeferred,
    ];
  }
}
