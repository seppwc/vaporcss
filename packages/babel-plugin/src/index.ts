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

export {
  compileStyleRules,
  shouldTransformCode,
  transformVaporModule,
  type StyleRulesMap,
  type TransformVaporResult,
  type VaporRule,
} from "./bundler";

export default declare((_babel, options: VaporPluginOptions): PluginObj => {
  return {
    name: "@vaporcss/babel-plugin",
    visitor: {
      Program: {
        enter(path, _state) {
          const state = new StateManager(_state, options);

          path.traverse({
            ImportDeclaration(importPath) {
              handleImports(importPath, state);
            },
          });

          if (state.hasImport("defineVar")) {
            path.traverse({
              CallExpression(p) {
                if (isDefineVarCall(p, state)) {
                  parseDefineVars(p, state);
                }
              },
            });
          }

          if (state.hasImport("defineStyles")) {
            path.traverse({
              CallExpression(p) {
                if (isDefineStylesCall(p, state)) {
                  parseDefineStyles(p, state);
                }
              },
            });
          }
        },
      },
    },
  };
});
