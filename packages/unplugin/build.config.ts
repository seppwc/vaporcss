import { defineBuildConfig } from "unbuild";

export default defineBuildConfig({
  entries: ["src/index"],
  clean: true,
  declaration: true,
  externals: [
    "unplugin",
    "vite",
    "rollup",
    "@vaporcss/babel-plugin",
    "@babel/core",
    "@babel/types",
  ],
  rollup: {
    emitCJS: true,
  },
});
