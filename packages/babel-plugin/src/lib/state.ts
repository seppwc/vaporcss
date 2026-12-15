import path from "path";
import { PluginPass } from "@babel/core";
import { VaporPluginOptions } from "..";
import { merge } from "./utils";

type vaporRuleset = { vaporcss: { rules: Array<[string, string]> } };

const validImports = ["defineStyles", "defineVar"];


const defaultOptions:VaporPluginOptions = {
  nesting: {
    enabled: false,
    depth: 1,
    atomic: false
  },
  pseudo: true,
  env: process.env.NODE_ENV as any ?? "production"
}

export class StateManager {

  private _errors: string[] = []
  private _imports: string[] = []
  private options: VaporPluginOptions
  private importNames: Record<string, string> = {
    "defineStyles": "defineStyles",
    "defineVar": "defineVar"
  }

  constructor(private _state: PluginPass, options: Partial<VaporPluginOptions>) {
    this.options = defaultOptions
    this._state.file.metadata = {
      ...this._state.file.metadata,
      vaporcss: {
        options: {},
        rules: [],
      },
    };
    this.setOptions(options)
  }


  isRemapped(importName:string): string | undefined {
    return this.importNames?.[importName]
  }

  reMapImportNames(importName:string, reMappedName:string) {
    this.importNames[reMappedName] = importName
  }

  setOptions(options: VaporPluginOptions) {
   this.options = merge(defaultOptions, options);

   (this._state.file.metadata as any).vaporcss.options = this.options  
  }

  get filename() {
    const filename = this._state.file.opts.filename;
    if (!filename) return undefined;

    const root = this._state.file.opts.root || process.cwd();
    return path
      .relative(root, path.resolve(root, filename))
      .split(path.sep)
      .join("/");
  }

  getOptions(): VaporPluginOptions{
    return this.options
  }

  getErrors(): string[] {
    return this._errors
  }

  setError(error: string) {
    this._errors.push(error)
  }

  get imports(): string[] {
    return this._imports
  }

  setImport(importType: string) {
    if(this.hasImport(importType)) return

    if(!validImports.includes(importType)) return 

    this._imports.push(importType)
  }

  hasImport(importType: string) {
    return this._imports.includes(this.importNames[importType])
  }

  get ruleset() {
    return (this._state.file.metadata as Record<string, any> & vaporRuleset)
      .vaporcss.rules;
  }

  hasRule(ruleHash: string): boolean {
    for (const rule of this.ruleset) if (rule[0] === ruleHash) return true;

    return false;
  }

  addRule(rule: [string, string]) {
    this.ruleset.push(rule);
  }
}
