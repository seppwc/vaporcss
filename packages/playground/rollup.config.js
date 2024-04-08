import { defineConfig } from "rollup";
import flatDts from "rollup-plugin-flat-dts";
import ts from "rollup-plugin-typescript2";
import { createRequire } from "node:module";
import vaporCssPlugin from "rollup-plugin-vapor";

const req = createRequire(import.meta.url);
const pkg = req("./package.json");

const externals = new Set([
  "react/jsx-runtime",
  ...Object.keys(pkg?.peerDependencies ?? {}),
  ...Object.keys(pkg?.dependencies ?? {}),
]);

export default defineConfig({
  input: "src/index.ts",
  plugins: [ts(), vaporCssPlugin()],
  external(id) {
    return externals.has(id);
  },
  output: [
    {
      format: "esm",
      file: "dist/index.js",
      plugins: [flatDts({'lib': 'dom', })],
    },
  ],
});
