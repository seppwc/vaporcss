import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import commonjs from "@rollup/plugin-commonjs";
import nodeResolve from "@rollup/plugin-node-resolve";
import replace from "@rollup/plugin-replace";
import { transform as esbuildTransform } from "esbuild";
import { rollup } from "rollup";
import vapor from "@vaporcss/plugin/rollup";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "dist/rollup");

function esbuildTsxPlugin() {
  return {
    name: "esbuild-tsx",
    async transform(code, id) {
      if (!/\.[mc]?tsx?$/.test(id)) return null;
      const loader = id.endsWith(".tsx") ? "tsx" : "ts";
      const result = await esbuildTransform(code, {
        loader,
        jsx: "automatic",
        sourcemap: false,
      });
      return { code: result.code, map: null };
    },
  };
}

fs.rmSync(outDir, { recursive: true, force: true });

const bundle = await rollup({
  input: path.join(rootDir, "src/main.tsx"),
  plugins: [
    vapor({ fileName: "vapor.css" }),
    esbuildTsxPlugin(),
    nodeResolve({ extensions: [".ts", ".tsx", ".mjs", ".js", ".jsx"] }),
    commonjs(),
    replace({
      preventAssignment: true,
      "process.env.NODE_ENV": JSON.stringify("production"),
    }),
  ],
});

await bundle.write({
  dir: outDir,
  format: "esm",
  entryFileNames: "bundle.js",
});
await bundle.close();
