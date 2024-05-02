import { declare } from "@babel/helper-plugin-utils";
import { StateManager } from "./lib/state";
import { parseDefineStyles } from "./transforms/define-styles";
import { parseDefineVars } from "./transforms/define-vars";
import { handleImports } from "./transforms/imports";
import { isDefineStylesCall, isDefineVarCall } from "./lib/utils";
import { PluginObj } from "@babel/core";

interface VaporPluginNestingOptions {
  enabled?: boolean;
  depth?: number;
  atomic?: boolean;
}

export interface VaporPluginOptions {
  env?: "development" | "production" | "test" | "staging";
  pseudo?: boolean;
  nesting?: VaporPluginNestingOptions;
}

export default declare((babel, options: VaporPluginOptions): PluginObj => {
  let state: StateManager;
  return {
    name: "@vaporcss/babel-plugin",
    visitor: {
      Program: {
        enter(path, _state) {
          state = new StateManager(_state, options);

          path.traverse({
            ImportDeclaration(path, _state) {
              handleImports(path, state);
            },
          });

          path.traverse({
            CallExpression(p) {
              if (state.hasImport("defineVar") && isDefineVarCall(p, state))
                parseDefineVars(p, state);

              if (
                state.hasImport("defineStyles") &&
                isDefineStylesCall(p, state)
              )
                parseDefineStyles(p, state);
            },
          });
        },
      },
    },
  };
});
