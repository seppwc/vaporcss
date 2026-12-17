import type { VaporContext } from "./context";
import type { HookProvider } from "./hook-provider";

export interface BundlerAdapter extends HookProvider {}

export interface AdapterFactory {
  create(ctx: VaporContext): BundlerAdapter;
}
