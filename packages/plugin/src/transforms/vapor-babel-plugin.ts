import { declare } from "@babel/helper-plugin-utils";
import type { PluginObj } from "@babel/core";
import type { VaporPluginOptions } from "@vaporcss/core";
import { ProgramTransformer } from "./program-transformer";

export default declare((_babel, options: VaporPluginOptions): PluginObj => {
  const transformer = new ProgramTransformer(options);

  return {
    name: "@vaporcss/plugin/babel",
    visitor: {
      Program: {
        enter: (path, pass) => transformer.onProgramEnter(path, pass),
      },
    },
  };
});
