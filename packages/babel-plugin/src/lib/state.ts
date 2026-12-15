import type { PluginPass } from "@babel/core";
import {
  StyleRule,
  VaporOptions,
  type VaporEnv,
  type VaporPluginOptions,
  type VaporRule,
} from "@vaporcss/core";
import { ImportRegistry } from "./import-registry";
import { ModuleMetadata } from "./module-metadata";

export class StateManager {
  public readonly imports = new ImportRegistry();
  private readonly options: VaporOptions;
  private readonly metadata: ModuleMetadata;

  constructor(
    private readonly pass: PluginPass,
    overrides: Partial<VaporPluginOptions> = {}
  ) {
    const defaultEnv =
      (process.env.NODE_ENV as VaporEnv | undefined) ?? "production";
    this.options = VaporOptions.create(overrides, defaultEnv);
    this.metadata = ModuleMetadata.create(
      this.options.toJSON(),
      this.pass.file.opts.filename ?? undefined
    );
    this.pass.file.metadata = {
      ...this.pass.file.metadata,
      vaporcss: this.metadata.payload,
    };
  }

  getOptions(): VaporPluginOptions {
    return this.options.toJSON();
  }

  get filename(): string | undefined {
    return this.metadata.scopeKey;
  }

  get ruleset(): VaporRule[] {
    return this.metadata.payload.rules;
  }

  hasRule(ruleHash: string): boolean {
    return this.metadata.hasRule(ruleHash);
  }

  addRule(rule: StyleRule | VaporRule): void {
    this.metadata.addRule(rule);
  }
}
