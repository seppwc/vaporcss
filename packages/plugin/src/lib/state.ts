import path from "node:path";
import type { NodePath, PluginPass } from "@babel/core";
import type * as t from "@babel/types";
import {
  StyleRule,
  VaporOptions,
  type VaporEnv,
  type VaporPluginOptions,
  type VaporRule,
} from "@vaporcss/core";
import { AstStyleEvaluator } from "../transforms/transforms/ast-evaluator";
import { ImportRegistry } from "./import-registry";
import { ModuleConstantResolver } from "./module-constant-resolver";
import { ModuleMetadata } from "./module-metadata";

function resolveProjectRelativePath(
  pass: PluginPass,
  filename: string | null | undefined = pass.file.opts.filename
): string | undefined {
  if (!filename) return undefined;

  const root = pass.file.opts.root || process.cwd();
  return path
    .relative(root, path.resolve(root, filename))
    .split(path.sep)
    .join("/");
}

export class StateManager {
  public readonly imports = new ImportRegistry();
  public readonly moduleResolver: ModuleConstantResolver;
  private readonly atRuleAliases: Record<string, string> = {};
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
      resolveProjectRelativePath(this.pass)
    );
    this.moduleResolver = new ModuleConstantResolver(undefined, {
      varPrefix: this.options.varPrefix,
      resolveScopeKey: (filePath) =>
        resolveProjectRelativePath(this.pass, filePath),
      evaluate: (filePath, expression) =>
        this.evaluateExpression(expression, filePath),
    });
    this.pass.file.metadata = {
      ...this.pass.file.metadata,
      vaporcss: this.metadata.payload,
    };
  }

  /** Evaluates a static expression, and follows the imports of its file. */
  evaluateExpression(
    expression: NodePath<t.Node>,
    filePath: string | undefined = this.sourceFilename
  ): unknown {
    return new AstStyleEvaluator({
      filename: filePath,
      moduleResolver: this.moduleResolver,
    }).evaluateExpression(expression);
  }

  getOptions(): VaporPluginOptions {
    return this.options.toJSON();
  }

  get filename(): string | undefined {
    return this.metadata.scopeKey;
  }

  get sourceFilename(): string | undefined {
    return this.pass.file.opts.filename ?? undefined;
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

  addAtRuleAliases(aliases: Readonly<Record<string, string>>): void {
    Object.assign(this.atRuleAliases, aliases);
  }

  getAtRuleAliases(): Readonly<Record<string, string>> {
    return this.atRuleAliases;
  }
}
