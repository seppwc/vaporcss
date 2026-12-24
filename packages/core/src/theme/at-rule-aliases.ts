export type AtRuleAliasesMap = Readonly<Record<string, string>>;

export interface NormalizedAtRuleAliases {
  breakpoints: Record<string, string>;
  containers: Record<string, string>;
  aliases: Record<string, string>;
}

function normalizeAliasKey(rawKey: string, kind: "breakpoint" | "container"): string {
  const trimmed = rawKey.trim();
  const normalized = trimmed.startsWith("@") ? trimmed.slice(1).trim() : trimmed;
  if (!normalized) {
    throw new Error(`ThemeCompiler: ${kind} alias name must not be empty`);
  }
  return normalized;
}

function normalizeAtRuleValue(
  rawValue: string,
  prefix: "@media" | "@container",
  aliasName: string,
  kind: "breakpoint" | "container"
): string {
  if (typeof rawValue !== "string") {
    throw new Error(
      `ThemeCompiler: ${kind} "${aliasName}" must be a non-empty string`
    );
  }

  const trimmed = rawValue.trim();
  if (!trimmed) {
    throw new Error(
      `ThemeCompiler: ${kind} "${aliasName}" must be a non-empty string`
    );
  }

  if (trimmed === prefix || trimmed.startsWith(`${prefix} `) || trimmed.startsWith(`${prefix}(`)) {
    return trimmed;
  }

  return `${prefix} ${trimmed}`;
}

export function buildAtRuleAliases(
  breakpointsInput: Readonly<Record<string, string>> = {},
  containersInput: Readonly<Record<string, string>> = {}
): NormalizedAtRuleAliases {
  const breakpoints: Record<string, string> = {};
  const containers: Record<string, string> = {};
  const aliases: Record<string, string> = {};

  for (const rawKey of Object.keys(breakpointsInput)) {
    const rawValue = breakpointsInput[rawKey];
    if (rawValue === undefined) continue;

    const lookupKey = normalizeAliasKey(rawKey, "breakpoint");
    const normalizedValue = normalizeAtRuleValue(
      rawValue,
      "@media",
      rawKey,
      "breakpoint"
    );

    breakpoints[rawKey] = normalizedValue;
    aliases[lookupKey] = normalizedValue;
  }

  for (const rawKey of Object.keys(containersInput)) {
    const rawValue = containersInput[rawKey];
    if (rawValue === undefined) continue;

    const lookupKey = normalizeAliasKey(rawKey, "container");
    if (Object.prototype.hasOwnProperty.call(aliases, lookupKey)) {
      throw new Error(
        `ThemeCompiler: duplicate query alias "${lookupKey}" in breakpoints and containers`
      );
    }

    const normalizedValue = normalizeAtRuleValue(
      rawValue,
      "@container",
      rawKey,
      "container"
    );

    containers[rawKey] = normalizedValue;
    aliases[lookupKey] = normalizedValue;
  }

  return { breakpoints, containers, aliases };
}

export function resolveAtRuleAlias(
  property: string,
  aliases?: AtRuleAliasesMap
): string | undefined {
  if (!aliases) {
    return undefined;
  }

  if (Object.prototype.hasOwnProperty.call(aliases, property)) {
    return aliases[property];
  }

  if (property.startsWith("@")) {
    const stripped = property.slice(1);
    if (Object.prototype.hasOwnProperty.call(aliases, stripped)) {
      return aliases[stripped];
    }
  }

  return undefined;
}
