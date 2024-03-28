import { declare } from "@babel/helper-plugin-utils";
import { PluginOptions } from "@babel/core";
import * as t from "@babel/types";
import { StateManager } from "./lib/state";
import {
  parseDefineStyles,
  transformDefineStyles,
} from "./transforms/define-styles";
import { transformDefineVars } from "./transforms/define-vars";

export default declare((babel, options: PluginOptions) => {
  let state: StateManager;
  return {
    name: "@vaporcss/babel-plugin",
    visitor: {
      ImportDeclaration: function ImportDeclaration(path, state) {
            // if (path.node.source.value !== "vaporcss") {
            //   state.set("import", false);
            //   return path.stop();
            // }
    
            // state.set("import", true);
            path.remove();
          },
      Program: {
        enter(path, _state) {
          state = new StateManager(_state);

          path.traverse({
            CallExpression(p) {
              parseDefineStyles(p, state);
            },
          });
        },
        exit(node) {},
      },
    },
  };
});