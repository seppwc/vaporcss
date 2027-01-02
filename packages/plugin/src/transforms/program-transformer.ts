import type { NodePath, PluginPass } from "@babel/core";
import type * as t from "@babel/types";
import {
  buildAtRuleAliases,
  type ThemeInput,
  type VaporPluginOptions,
} from "@vaporcss/core";
import { StateManager } from "../lib/state";
import { AstStyleEvaluator } from "./transforms/ast-evaluator";
import { parseDefineGlobalStyles } from "./transforms/define-global-styles";
import { parseDefineKeyframes } from "./transforms/define-keyframes";
import { parseDefineStyles } from "./transforms/define-styles";
import { parseDefineTheme } from "./transforms/define-theme";
import { parseDefineVariant } from "./transforms/define-variant";
import { inlineImportedVars, parseDefineVars } from "./transforms/define-vars";
import { handleImports } from "./transforms/imports";

function loadImportedThemeAliases(
  specifiers: readonly string[],
  state: StateManager
): void {
  const sourceFilename = state.sourceFilename;
  if (!sourceFilename || specifiers.length === 0) return;

  for (const specifier of specifiers) {
    const definitions = state.moduleResolver.resolveThemeDefinitionsInModule(
      sourceFilename,
      specifier
    );
    for (const definition of definitions) {
      const evaluator = new AstStyleEvaluator({
        filename: definition.filePath,
        moduleResolver: state.moduleResolver,
      });
      const themeInput = evaluator.evaluateObject(
        definition.argPath
      ) as unknown as ThemeInput;
      const { aliases } = buildAtRuleAliases(
        themeInput.breakpoints,
        themeInput.containers
      );
      state.addAtRuleAliases(aliases);
    }
  }
}

export class ProgramTransformer {
  constructor(private readonly options: VaporPluginOptions = {}) {}

  onProgramEnter(path: NodePath<t.Program>, pass: PluginPass): void {
    const state = new StateManager(pass, this.options);
    const importedSpecifiers: string[] = [];
    const moduleImports: Array<NodePath<t.ImportDeclaration>> = [];

    path.traverse({
      ImportDeclaration(importPath) {
        if (importPath.node.source.value !== "vaporcss") {
          importedSpecifiers.push(importPath.node.source.value);
          moduleImports.push(importPath);
        }
        handleImports(importPath, state);
      },
    });

    if (
      state.imports.hasImport("defineTheme") ||
      state.imports.hasImport("defineGlobalStyles") ||
      state.imports.hasImport("defineStyles")
    ) {
      loadImportedThemeAliases(importedSpecifiers, state);
    }

    if (state.imports.hasAnyImport()) {
      for (const importPath of moduleImports) {
        inlineImportedVars(importPath, state);
      }
    }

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
