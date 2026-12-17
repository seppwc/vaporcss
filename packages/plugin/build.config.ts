import { fileURLToPath } from "node:url";
import { defineBuildConfig } from "unbuild";

export default defineBuildConfig({
  entries: [
    { input: "src/index", name: "index" },
    { input: "src/domain/babel/index", name: "babel" },
    { input: "src/domain/vite/index", name: "vite" },
    { input: "src/domain/rollup/index", name: "rollup" },
    { input: "src/domain/rolldown/index", name: "rolldown" },
    { input: "src/domain/esbuild/index", name: "esbuild" },
    { input: "src/domain/webpack/index", name: "webpack" },
    { input: "src/domain/rspack/index", name: "rspack" },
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
