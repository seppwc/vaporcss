import type { NodePath } from "@babel/core";
import * as t from "@babel/types";
import {
  VariantCompiler,
  type CompiledCompoundVariant,
  type CompiledVariantResult,
} from "@vaporcss/core";
import type { StateManager } from "../../lib/state";
import { AstStyleEvaluator } from "./ast-evaluator";

const VALID_IDENTIFIER = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/;

function unwrapTsExpression(path: NodePath<t.Node>): NodePath<t.Node> {
  let current = path;
  while (
    current.isTSAsExpression() ||
    current.isTSSatisfiesExpression() ||
    current.isTSNonNullExpression() ||
    current.isTSTypeAssertion() ||
    current.isParenthesizedExpression()
  ) {
    current = current.get("expression");
  }
  return current;
}

function toPropertyKey(key: string): t.Identifier | t.StringLiteral {
  return VALID_IDENTIFIER.test(key) ? t.identifier(key) : t.stringLiteral(key);
}

function buildStringRecordAst(
  record: Record<string, string>
): t.ObjectExpression {
  return t.objectExpression(
    Object.keys(record).map((key) =>
      t.objectProperty(toPropertyKey(key), t.stringLiteral(record[key]!))
    )
  );
}

function buildVariantsMapAst(
  variants: Record<string, Record<string, string>>
): t.ObjectExpression {
  return t.objectExpression(
    Object.keys(variants).map((groupKey) =>
      t.objectProperty(
        toPropertyKey(groupKey),
        buildStringRecordAst(variants[groupKey]!)
      )
    )
  );
}

function buildConditionValueAst(
  value: string | string[]
): t.StringLiteral | t.ArrayExpression {
  if (Array.isArray(value)) {
    return t.arrayExpression(value.map((item) => t.stringLiteral(item)));
  }
  return t.stringLiteral(value);
}

function buildCompoundVariantsAst(
  compoundVariants: CompiledCompoundVariant[]
): t.ArrayExpression {
  return t.arrayExpression(
    compoundVariants.map((entry) =>
      t.arrayExpression([
        t.objectExpression(
          Object.keys(entry.variants).map((key) =>
            t.objectProperty(
              toPropertyKey(key),
              buildConditionValueAst(entry.variants[key]!)
            )
          )
        ),
        t.stringLiteral(entry.className),
      ])
    )
  );
}

function hasOwnPropertyCall(
  obj: t.Expression,
  prop: t.Expression
): t.CallExpression {
  return t.callExpression(
    t.memberExpression(
      t.memberExpression(
        t.memberExpression(
          t.identifier("Object"),
          t.identifier("prototype")
        ),
        t.identifier("hasOwnProperty")
      ),
      t.identifier("call")
    ),
    [obj, prop]
  );
}

function isDefinedCheck(expr: t.Expression): t.BinaryExpression {
  return t.binaryExpression(
    "!==",
    expr,
    t.identifier("undefined")
  );
}

function isNotNullCheck(expr: t.Expression): t.BinaryExpression {
  return t.binaryExpression("!==", expr, t.nullLiteral());
}

function isPresentCheck(expr: t.Expression): t.LogicalExpression {
  return t.logicalExpression(
    "&&",
    isDefinedCheck(t.cloneNode(expr)),
    isNotNullCheck(t.cloneNode(expr))
  );
}

function buildBaseArrayDecl(): t.VariableDeclaration {
  return t.variableDeclaration("const", [
    t.variableDeclarator(
      t.identifier("_c"),
      t.conditionalExpression(
        t.identifier("_b"),
        t.arrayExpression([t.identifier("_b")]),
        t.arrayExpression([])
      )
    ),
  ]);
}

function buildReturnJoin(): t.ReturnStatement {
  return t.returnStatement(
    t.callExpression(
      t.memberExpression(t.identifier("_c"), t.identifier("join")),
      [t.stringLiteral(" ")]
    )
  );
}

function buildSimpleVariantRuntime(
  compiled: CompiledVariantResult
): t.Expression {
  const optionsMember = t.memberExpression(
    t.identifier("_o"),
    t.identifier("_k"),
    true
  );
  const variantGroup = t.memberExpression(
    t.identifier("_v"),
    t.identifier("_k"),
    true
  );
  const variantValue = t.memberExpression(
    t.cloneNode(variantGroup),
    t.identifier("_sv"),
    true
  );

  const innerFn = t.arrowFunctionExpression(
    [t.identifier("_o")],
    t.blockStatement([
      buildBaseArrayDecl(),
      t.forInStatement(
        t.variableDeclaration("const", [
          t.variableDeclarator(t.identifier("_k")),
        ]),
        t.identifier("_v"),
        t.blockStatement([
          t.variableDeclaration("const", [
            t.variableDeclarator(
              t.identifier("_val"),
              t.conditionalExpression(
                t.logicalExpression(
                  "&&",
                  t.identifier("_o"),
                  isPresentCheck(optionsMember)
                ),
                t.cloneNode(optionsMember),
                t.memberExpression(
                  t.identifier("_d"),
                  t.identifier("_k"),
                  true
                )
              )
            ),
          ]),
          t.ifStatement(
            isPresentCheck(t.identifier("_val")),
            t.blockStatement([
              t.variableDeclaration("const", [
                t.variableDeclarator(
                  t.identifier("_sv"),
                  t.callExpression(t.identifier("String"), [
                    t.identifier("_val"),
                  ])
                ),
              ]),
              t.ifStatement(
                t.logicalExpression(
                  "&&",
                  hasOwnPropertyCall(
                    t.cloneNode(variantGroup),
                    t.identifier("_sv")
                  ),
                  t.cloneNode(variantValue)
                ),
                t.blockStatement([
                  t.expressionStatement(
                    t.callExpression(
                      t.memberExpression(
                        t.identifier("_c"),
                        t.identifier("push")
                      ),
                      [t.cloneNode(variantValue)]
                    )
                  ),
                ])
              ),
            ])
          ),
        ])
      ),
      buildReturnJoin(),
    ])
  );

  const factoryFn = t.arrowFunctionExpression(
    [t.identifier("_b"), t.identifier("_v"), t.identifier("_d")],
    innerFn
  );

  return t.callExpression(factoryFn, [
    t.stringLiteral(compiled.base),
    buildVariantsMapAst(compiled.variants),
    buildStringRecordAst(compiled.defaultVariants),
  ]);
}

function buildCompoundVariantRuntime(
  compiled: CompiledVariantResult
): t.Expression {
  const optionsMember = t.memberExpression(
    t.identifier("_o"),
    t.identifier("_k"),
    true
  );
  const selectedMember = t.memberExpression(
    t.identifier("_s"),
    t.identifier("_k"),
    true
  );
  const variantGroup = t.memberExpression(
    t.identifier("_v"),
    t.identifier("_k"),
    true
  );
  const variantValue = t.memberExpression(
    t.cloneNode(variantGroup),
    t.cloneNode(selectedMember),
    true
  );

  const selectedInit = t.variableDeclaration("const", [
    t.variableDeclarator(
      t.identifier("_s"),
      t.callExpression(
        t.memberExpression(t.identifier("Object"), t.identifier("assign")),
        [t.objectExpression([]), t.identifier("_d")]
      )
    ),
  ]);

  const variantsLoop = t.forInStatement(
    t.variableDeclaration("const", [t.variableDeclarator(t.identifier("_k"))]),
    t.identifier("_v"),
    t.blockStatement([
      t.ifStatement(
        t.logicalExpression(
          "&&",
          t.identifier("_o"),
          isPresentCheck(optionsMember)
        ),
        t.blockStatement([
          t.expressionStatement(
            t.assignmentExpression(
              "=",
              t.cloneNode(selectedMember),
              t.callExpression(t.identifier("String"), [
                t.cloneNode(optionsMember),
              ])
            )
          ),
        ])
      ),
      t.ifStatement(
        t.logicalExpression(
          "&&",
          t.logicalExpression(
            "&&",
            hasOwnPropertyCall(t.identifier("_s"), t.identifier("_k")),
            hasOwnPropertyCall(
              t.cloneNode(variantGroup),
              t.cloneNode(selectedMember)
            )
          ),
          t.cloneNode(variantValue)
        ),
        t.blockStatement([
          t.expressionStatement(
            t.callExpression(
              t.memberExpression(t.identifier("_c"), t.identifier("push")),
              [t.cloneNode(variantValue)]
            )
          ),
        ])
      ),
    ])
  );

  const entryCond = t.memberExpression(
    t.identifier("_entry"),
    t.numericLiteral(0),
    true
  );
  const entryClass = t.memberExpression(
    t.identifier("_entry"),
    t.numericLiteral(1),
    true
  );

  const compoundLoop = t.forStatement(
    t.variableDeclaration("let", [
      t.variableDeclarator(t.identifier("_i"), t.numericLiteral(0)),
    ]),
    t.binaryExpression(
      "<",
      t.identifier("_i"),
      t.memberExpression(t.identifier("_cv"), t.identifier("length"))
    ),
    t.updateExpression("++", t.identifier("_i")),
    t.blockStatement([
      t.variableDeclaration("const", [
        t.variableDeclarator(
          t.identifier("_entry"),
          t.memberExpression(t.identifier("_cv"), t.identifier("_i"), true)
        ),
      ]),
      t.variableDeclaration("const", [
        t.variableDeclarator(t.identifier("_cond"), entryCond),
      ]),
      t.variableDeclaration("let", [
        t.variableDeclarator(t.identifier("_match"), t.booleanLiteral(true)),
      ]),
      t.forInStatement(
        t.variableDeclaration("const", [
          t.variableDeclarator(t.identifier("_k")),
        ]),
        t.identifier("_cond"),
        t.blockStatement([
          t.variableDeclaration("const", [
            t.variableDeclarator(
              t.identifier("_exp"),
              t.memberExpression(
                t.identifier("_cond"),
                t.identifier("_k"),
                true
              )
            ),
          ]),
          t.ifStatement(
            t.conditionalExpression(
              t.callExpression(
                t.memberExpression(
                  t.identifier("Array"),
                  t.identifier("isArray")
                ),
                [t.identifier("_exp")]
              ),
              t.unaryExpression(
                "!",
                t.callExpression(
                  t.memberExpression(
                    t.identifier("_exp"),
                    t.identifier("includes")
                  ),
                  [t.cloneNode(selectedMember)]
                )
              ),
              t.binaryExpression(
                "!==",
                t.cloneNode(selectedMember),
                t.identifier("_exp")
              )
            ),
            t.blockStatement([
              t.expressionStatement(
                t.assignmentExpression(
                  "=",
                  t.identifier("_match"),
                  t.booleanLiteral(false)
                )
              ),
              t.breakStatement(),
            ])
          ),
        ])
      ),
      t.ifStatement(
        t.logicalExpression(
          "&&",
          t.identifier("_match"),
          t.cloneNode(entryClass)
        ),
        t.blockStatement([
          t.expressionStatement(
            t.callExpression(
              t.memberExpression(t.identifier("_c"), t.identifier("push")),
              [t.cloneNode(entryClass)]
            )
          ),
        ])
      ),
    ])
  );

  const innerFn = t.arrowFunctionExpression(
    [t.identifier("_o")],
    t.blockStatement([
      buildBaseArrayDecl(),
      selectedInit,
      variantsLoop,
      compoundLoop,
      buildReturnJoin(),
    ])
  );

  const factoryFn = t.arrowFunctionExpression(
    [
      t.identifier("_b"),
      t.identifier("_v"),
      t.identifier("_d"),
      t.identifier("_cv"),
    ],
    innerFn
  );

  return t.callExpression(factoryFn, [
    t.stringLiteral(compiled.base),
    buildVariantsMapAst(compiled.variants),
    buildStringRecordAst(compiled.defaultVariants),
    buildCompoundVariantsAst(compiled.compoundVariants),
  ]);
}

function buildRuntimeAst(compiled: CompiledVariantResult): t.Expression {
  const hasVariants = Object.keys(compiled.variants).length > 0;
  const hasCompoundVariants = compiled.compoundVariants.length > 0;

  if (!hasVariants && !hasCompoundVariants) {
    return t.arrowFunctionExpression([], t.stringLiteral(compiled.base));
  }

  if (!hasCompoundVariants) {
    return buildSimpleVariantRuntime(compiled);
  }

  return buildCompoundVariantRuntime(compiled);
}

export function parseDefineVariant(
  path: NodePath<t.CallExpression>,
  state: StateManager
): void {
  const rawArg = path.get("arguments")[0];
  if (!rawArg) return;

  const arg = unwrapTsExpression(rawArg);
  if (!arg.isObjectExpression()) return;

  const options = state.getOptions();
  const compiler = new VariantCompiler({
    classPrefix: options.classPrefix,
  });

  const evaluator = new AstStyleEvaluator({
    filename: state.sourceFilename,
    moduleResolver: state.moduleResolver,
    allowObjectArrays: true,
    allowBooleans: true,
  });

  const variantInput = evaluator.evaluateVariantObject(arg);
  const compiled = compiler.compile(variantInput);

  for (const rule of compiled.rules) {
    state.addRule(rule);
  }

  path.replaceWith(buildRuntimeAst(compiled));
}
