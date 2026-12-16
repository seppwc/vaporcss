export class ScopeKey {
  private constructor(public readonly value: string) {}

  static fromFilename(filename?: string): ScopeKey | undefined {
    if (!filename) return undefined;
    const normalized = filename.replace(/\\/g, "/");
    return new ScopeKey(normalized.split("/").slice(-2).join("/"));
  }
}
