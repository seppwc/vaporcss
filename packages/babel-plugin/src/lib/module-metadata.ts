import {
  ScopeKey,
  StyleRule,
  type VaporPluginOptions,
  type VaporRule,
} from "@vaporcss/core";

export interface VaporMetadataPayload {
  options: VaporPluginOptions;
  rules: VaporRule[];
}

export class ModuleMetadata {
  public readonly scopeKey: string | undefined;
  public readonly payload: VaporMetadataPayload;

  private constructor(
    scopeKey: string | undefined,
    payload: VaporMetadataPayload
  ) {
    this.scopeKey = scopeKey;
    this.payload = payload;
  }

  static create(
    options: VaporPluginOptions,
    filename?: string
  ): ModuleMetadata {
    const scopeKey = ScopeKey.fromFilename(filename)?.value;
    return new ModuleMetadata(scopeKey, {
      options,
      rules: [],
    });
  }

  hasRule(ruleHash: string): boolean {
    return this.payload.rules.some(([hash]) => hash === ruleHash);
  }

  addRule(rule: StyleRule | VaporRule): void {
    const tuple = rule instanceof StyleRule ? rule.toTuple() : rule;
    if (!this.hasRule(tuple[0])) {
      this.payload.rules.push(tuple);
    }
  }
}

export function extractRulesFromMeta(meta: unknown): VaporRule[] | undefined {
  if (!meta || typeof meta !== "object") {
    return undefined;
  }
  const vaporcss = (meta as { vaporcss?: { rules?: unknown } }).vaporcss;
  if (!vaporcss || !Array.isArray(vaporcss.rules)) {
    return undefined;
  }
  return vaporcss.rules as VaporRule[];
}
