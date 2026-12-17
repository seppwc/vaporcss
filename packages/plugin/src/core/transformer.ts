import type { UnpluginOptions } from "unplugin";
import { transformVaporModule } from "../lib/bundler";
import type { VaporContext } from "./context";
import type { HookProvider } from "./hook-provider";

export class Transformer implements HookProvider {
  constructor(private readonly ctx: VaporContext) {}

  hooks(): UnpluginOptions[] {
    return [
      {
        name: "vaporcss:transform",
        enforce: "pre",
        buildStart: () => {
          this.ctx.ruleStore.reset();
        },
        transform: async (code, id) => {
          const result = await transformVaporModule(
            code,
            id,
            this.ctx.options
          );
          if (!result) {
            return null;
          }

          this.ctx.ruleStore.update(id, result.rules);
          return {
            code: result.code,
            map: result.map,
            meta: result.metadata,
          };
        },
      },
    ];
  }
}
