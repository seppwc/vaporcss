import { PluginPass } from "@babel/core";

type vaporRuleset = { vaporcss: { rules: Array<[string, string]> } };

export class StateManager {
  constructor(private _state: PluginPass) {
    this._state.file.metadata = {
      ...this._state.file.metadata,
      vaporcss: {
        rules: [],
      },
    };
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
