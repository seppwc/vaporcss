import type { UnpluginOptions } from "unplugin";

export interface HookProvider {
  hooks(): UnpluginOptions[];
}

export const composeHooks = (parts: HookProvider[]): UnpluginOptions[] =>
  parts.flatMap((part) => part.hooks());
