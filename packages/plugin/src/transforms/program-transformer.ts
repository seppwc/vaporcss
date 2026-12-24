import type { NodePath, PluginPass } from "@babel/core";
import type * as t from "@babel/types";
import type { VaporPluginOptions } from "@vaporcss/core";
import { StateManager } from "../lib/state";
import { parseDefineGlobalStyles } from "./transforms/define-global-styles";
import { parseDefineKeyframes } from "./transforms/define-keyframes";
import { parseDefineStyles } from "./transforms/define-styles";
import { parseDefineTheme } from "./transforms/define-theme";
import { parseDefineVariant } from "./transforms/define-variant";
import { parseDefineVars } from "./transforms/define-vars";
import { handleImports } from "./transforms/imports";

export class ProgramTransformer {
  constructor(private readonly options: VaporPluginOptions = {}) {}

  onProgramEnter(path: NodePath<t.Program>, pass: PluginPass): void {
    const state = new StateManager(pass, this.options);

    path.traverse({
      ImportDeclaration(importPath) {
        handleImports(importPath, state);
      },
    });

    if (state.imports.hasImport("defineVar")) {
      path.traverse({
        CallExpression(callPath) {
          if (state.imports.isCallTo(callPath, "defineVar")) {
            parseDefineVars(callPath, state);
          }
        },
      });
    }

    if (state.imports.hasImport("defineTheme")) {
      path.traverse({
        CallExpression(callPath) {
          if (state.imports.isCallTo(callPath, "defineTheme")) {
            parseDefineTheme(callPath, state);
          }
        },
      });
    }

    if (state.imports.hasImport("defineKeyframes")) {
      path.traverse({
        CallExpression(callPath) {
          if (state.imports.isCallTo(callPath, "defineKeyframes")) {
            parseDefineKeyframes(callPath, state);
          }
        },
      });
    }

    if (state.imports.hasImport("defineGlobalStyles")) {
      path.traverse({
        CallExpression(callPath) {
          if (state.imports.isCallTo(callPath, "defineGlobalStyles")) {
            parseDefineGlobalStyles(callPath, state);
          }
        },
      });
    }

    if (state.imports.hasImport("defineStyles")) {
      path.traverse({
        CallExpression(callPath) {
          if (state.imports.isCallTo(callPath, "defineStyles")) {
            parseDefineStyles(callPath, state);
          }
        },
      });
    }

    if (state.imports.hasImport("defineVariant")) {
      path.traverse({
        CallExpression(callPath) {
          if (state.imports.isCallTo(callPath, "defineVariant")) {
            parseDefineVariant(callPath, state);
          }
        },
      });
    }
  }
}
