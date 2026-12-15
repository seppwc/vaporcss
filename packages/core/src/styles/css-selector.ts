export class CssSelector {
  private constructor(public readonly value: string) {}

  static root(): CssSelector {
    return new CssSelector("");
  }

  static fromRaw(raw: string): CssSelector {
    return new CssSelector(raw);
  }

  nest(child: string): CssSelector {
    if (!child.includes("&")) {
      return new CssSelector(this.value + child);
    }

    if (child.startsWith("&") && child.indexOf("&", 1) === -1) {
      return new CssSelector(this.value + child.slice(1));
    }

    if (this.value === "") {
      return new CssSelector(child);
    }

    return new CssSelector(child.replace(/&/g, this.value));
  }

  formatForClass(className: string): string {
    const base = `.${className}`;
    if (this.value === "") {
      return base;
    }
    if (this.value.includes("&")) {
      return this.value.replace(/&/g, base);
    }
    return `${base}${this.value}`;
  }
}
