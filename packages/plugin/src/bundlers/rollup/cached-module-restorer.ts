import type { UnpluginOptions } from "unplugin";
import type { HookProvider } from "../../core/hook-provider";
import type { RuleStore } from "../../core/rule-store";
import { extractRulesFromMeta } from "../../lib/module-metadata";

export class CachedModuleRestorer implements HookProvider {
  constructor(private readonly ruleStore: RuleStore) {}

  hooks(): UnpluginOptions[] {
    const shouldTransformCachedModule = ({
      id,
      meta,
    }: {
      id: string;
      meta: unknown;
    }) => {
      const rules = extractRulesFromMeta(meta);
      if (rules) {
        this.ruleStore.update(id, rules);
      }
      return false;
    };

    return [
      {
        name: "vaporcss:cached-module-restorer",
        rollup: { shouldTransformCachedModule },
        rolldown: { shouldTransformCachedModule },
      },
    ];
  }
}
