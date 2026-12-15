import { hash } from "../primitives/hash";

export interface CssVariableInput {
  name: string;
  scopeKey?: string;
  fallbacks: Array<string | number>;
  varPrefix?: string;
}

export class CssVariable {
  public readonly propertyName: string;
  public readonly fallbacks: readonly (string | number)[];

  private constructor(
    propertyName: string,
    fallbacks: readonly (string | number)[]
  ) {
    this.propertyName = propertyName;
    this.fallbacks = fallbacks;
  }

  static create(input: CssVariableInput): CssVariable {
    if (!input.name.trim()) {
      throw new Error("CssVariable: variable name must not be empty");
    }

    const scopeKey = input.scopeKey ?? "";
    const prefix = input.varPrefix ?? "vcp-";
    const propertyName = `--${prefix}${hash(
      input.name + scopeKey,
      input.fallbacks.join("")
    )}`;
    return new CssVariable(propertyName, [...input.fallbacks]);
  }

  toPropertyName(): string {
    return this.propertyName;
  }

  toVarExpression(): string {
    if (this.fallbacks.length === 0) {
      return `var(${this.propertyName})`;
    }
    return `var(${this.propertyName},${this.fallbacks.join(", ")})`;
  }
}
