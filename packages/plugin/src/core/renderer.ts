import type { ModuleRules } from "./rule-store";

export type VaporBundleEntry =
  | { type: "chunk"; code: string }
  | { type: "asset"; source: string | Uint8Array };

export type VaporOutputBundle = Record<string, VaporBundleEntry>;

/** The rules and output of a bundle that was generated before the current one. */
export interface EarlierBuild {
  rules: ModuleRules;
  sources: readonly string[];
}

export interface Renderer {
  render(
    bundle?: VaporOutputBundle,
    earlierBuilds?: readonly EarlierBuild[]
  ): string | null;
}
