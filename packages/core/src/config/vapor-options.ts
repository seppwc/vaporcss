export interface VaporPluginNestingOptions {
  enabled?: boolean;
  depth?: number;
  atomic?: boolean;
}

export type VaporEnv = "development" | "production" | "test" | "staging";

export interface VaporPluginOptions {
  env?: VaporEnv;
  pseudo?: boolean;
  nesting?: VaporPluginNestingOptions;
}

export class VaporOptions {
  public readonly env: VaporEnv;
  public readonly pseudo: boolean;
  public readonly nesting: Required<VaporPluginNestingOptions>;

  private constructor(
    env: VaporEnv,
    pseudo: boolean,
    nesting: Required<VaporPluginNestingOptions>
  ) {
    this.env = env;
    this.pseudo = pseudo;
    this.nesting = nesting;
  }

  static create(
    overrides: Partial<VaporPluginOptions> = {},
    defaultEnv: VaporEnv = "production"
  ): VaporOptions {
    return new VaporOptions(
      overrides.env ?? defaultEnv,
      overrides.pseudo ?? true,
      {
        enabled: overrides.nesting?.enabled ?? false,
        depth: overrides.nesting?.depth ?? 1,
        atomic: overrides.nesting?.atomic ?? false,
      }
    );
  }

  toJSON(): VaporPluginOptions {
    return {
      env: this.env,
      pseudo: this.pseudo,
      nesting: { ...this.nesting },
    };
  }
}
