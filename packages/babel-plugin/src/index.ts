import { declare } from "@babel/helper-plugin-utils";
import { PluginOptions } from "@babel/core";
import * as t from "@babel/types";
import { StateManager } from "./lib/state";
import { parseDefineStyles } from "./transforms/define-styles";
import { transformDefineVars } from "./transforms/define-vars";
import { handleImports } from "./transforms/imports";

interface VaporPluginNestingOptions {
  enabled?: boolean;
  depth?: number;
  atomic?: boolean;
}

interface VaporPluginOptions {
  mode: "development" | "production" | "testing" | "staging";
  nesting?: VaporPluginNestingOptions;
}

export default declare((babel, options: PluginOptions) => {
  let state: StateManager;
  return {
    name: "@vaporcss/babel-plugin",
    visitor: {
      Program: {
        enter(path, _state) {
          state = new StateManager(_state);
          path.traverse({
            ImportDeclaration(path, _state) {
              handleImports(path, state);
            },
            CallExpression(p) {
              if(state.hasImport("defineStyles")) parseDefineStyles(p, state);
            },
          });
        },
        exit(node) {
          // console.log(node)
        },
      },
    },
  };
});
