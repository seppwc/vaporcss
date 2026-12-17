import { fileURLToPath } from "node:url";
import { defineBuildConfig } from "unbuild";

export default defineBuildConfig({
  entries: [
    { input: "src/index", name: "index" },
    { input: "src/transforms/index", name: "babel" },
    { input: "src/bundlers/vite/index", name: "vite" },
    { input: "src/bundlers/rollup/index", name: "rollup" },
    { input: "src/bundlers/rolldown/index", name: "rolldown" },
    { input: "src/bundlers/esbuild/index", name: "esbuild" },
    { input: "src/bundlers/webpack/index", name: "webpack" },
    { input: "src/bundlers/rspack/index", name: "rspack" },
  ],
  clean: true,
  declaration: true,
  alias: {
    "@vaporcss/core": fileURLToPath(
      new URL("../core/src/index.ts", import.meta.url)
    ),
  },
  externals: [
    "@babel/core",
    "@babel/helper-plugin-utils",
    "@babel/types",
    "lightningcss",
    "unplugin",
    "vite",
    "rollup",
  ],
  rollup: {
    emitCJS: true,
    inlineDependencies: true,
  },
});
