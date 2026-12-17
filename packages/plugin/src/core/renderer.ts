export type VaporBundleEntry =
  | { type: "chunk"; code: string }
  | { type: "asset"; source: string | Uint8Array };

export type VaporOutputBundle = Record<string, VaporBundleEntry>;

export interface Renderer {
  render(bundle?: VaporOutputBundle): string | null;
}
