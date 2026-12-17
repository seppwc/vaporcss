import type { VaporPluginOptions } from "@vaporcss/core";
import type { Renderer } from "./renderer";
import type { RuleStore } from "./rule-store";

export class VaporContext {
  constructor(
    readonly options: VaporPluginOptions,
    readonly fileName: string,
    readonly ruleStore: RuleStore,
    readonly renderer: Renderer
  ) {}
}
