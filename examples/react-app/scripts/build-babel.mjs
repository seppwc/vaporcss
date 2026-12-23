import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transformFileAsync } from "@babel/core";
import { compileStyleRules, extractRulesFromMeta } from "@vaporcss/plugin";
import vaporBabel from "@vaporcss/plugin/babel";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const srcDir = path.join(rootDir, "src");
const outDir = path.join(rootDir, "dist/babel");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const rulesByFile = {};

for (const entry of fs.readdirSync(srcDir)) {
  if (!/\.[mc]?tsx?$/.test(entry)) continue;
  const inputPath = path.join(srcDir, entry);
  const result = await transformFileAsync(inputPath, {
    babelrc: false,
    plugins: [vaporBabel],
    presets: [
      ["@babel/preset-react", { runtime: "automatic" }],
      "@babel/preset-typescript",
    ],
  });

  if (!result || result.code == null) {
    throw new Error(`Babel failed to transform ${entry}`);
  }

  const outFile = path.join(outDir, entry.replace(/\.tsx?$/, ".js"));
  fs.writeFileSync(outFile, result.code);

  const rules = extractRulesFromMeta(result.metadata);
  if (rules.length > 0) {
    rulesByFile[entry] = rules;
  }
}

const css = compileStyleRules(rulesByFile, { fileName: "vapor.css" });
fs.writeFileSync(path.join(outDir, "vapor.css"), css);
