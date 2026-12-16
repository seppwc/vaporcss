export type VaporEnv = "development" | "production" | "test" | "staging";

export interface VaporPluginOptions {
  env?: VaporEnv;
  classPrefix?: string;
  varPrefix?: string;
  themeVarPrefix?: string;
  includeClassNames?: boolean;
  fileName?: string;
}

export class VaporOptions {
  public readonly env: VaporEnv;
  public readonly classPrefix: string;
  public readonly varPrefix: string;
  public readonly themeVarPrefix: string;
  public readonly includeClassNames: boolean;
  public readonly fileName: string;

  private constructor(
    env: VaporEnv,
    classPrefix: string,
    varPrefix: string,
    themeVarPrefix: string,
    includeClassNames: boolean,
    fileName: string
  ) {
    this.env = env;
    this.classPrefix = classPrefix;
    this.varPrefix = varPrefix;
    this.themeVarPrefix = themeVarPrefix;
    this.includeClassNames = includeClassNames;
    this.fileName = fileName;
  }

  static create(
    overrides: Partial<VaporPluginOptions> = {},
    defaultEnv: VaporEnv = "production"
  ): VaporOptions {
    const env = overrides.env ?? defaultEnv;
    const includeClassNames =
      overrides.includeClassNames ?? env !== "production";

    return new VaporOptions(
      env,
      overrides.classPrefix ?? "vpr-",
      overrides.varPrefix ?? "vcp-",
      overrides.themeVarPrefix ?? overrides.varPrefix ?? "vth-",
      includeClassNames,
      overrides.fileName ?? "vapor.css"
    );
  }

  toJSON(): Required<VaporPluginOptions> {
    return {
      env: this.env,
      classPrefix: this.classPrefix,
      varPrefix: this.varPrefix,
      themeVarPrefix: this.themeVarPrefix,
      includeClassNames: this.includeClassNames,
      fileName: this.fileName,
    };
  }
}
