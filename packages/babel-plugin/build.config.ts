import { fileURLToPath } from "node:url";
import { defineBuildConfig } from "unbuild";

export default defineBuildConfig({
  entries: ["src/index"],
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
  ],
  rollup: {
    emitCJS: true,
    inlineDependencies: true,
  },
});
