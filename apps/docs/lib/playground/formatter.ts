import * as prettier from "prettier/standalone.js";
import babelPlugin from "prettier/plugins/babel.js";
import estreePlugin from "prettier/plugins/estree.js";
import htmlPlugin from "prettier/plugins/html.js";
import typescriptPlugin from "prettier/plugins/typescript.js";
import type { PlaygroundFramework } from "./templates";

export async function formatPlaygroundCode(
  framework: PlaygroundFramework,
  code: string
): Promise<string> {
  if (framework === "vue") {
    return prettier.format(code, {
      parser: "vue",
      plugins: [htmlPlugin, typescriptPlugin, babelPlugin, estreePlugin],
      semi: true,
      singleQuote: false,
      tabWidth: 2,
    });
  }

  return prettier.format(code, {
    parser: "typescript",
    plugins: [typescriptPlugin, estreePlugin],
    semi: true,
    singleQuote: false,
    tabWidth: 2,
  });
}
