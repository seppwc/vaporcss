import { PluginPass } from "@babel/core";

type vaporRuleset = { vaporcss: { rules: Array<[string, string]> } };

const validImports = ["defineStyles", "defineVars"];

export class StateManager {

  private _errors: string[] = []
  private _imports: string[] = []

  constructor(private _state: PluginPass) {
    this._state.file.metadata = {
      ...this._state.file.metadata,
      vaporcss: {
        rules: [],
      },
    };
  }


  getErrors(): string[] {
    return this._errors
  }

  setError(error: string) {
    this._errors.push(error)
  }


  setImport(importType: string) {
    if(this.hasImport(importType)) return

    if(!validImports.includes(importType)) return 

    this._imports.push(importType)
  }

  hasImport(importType: string) {
    return this._imports.includes(importType)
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
