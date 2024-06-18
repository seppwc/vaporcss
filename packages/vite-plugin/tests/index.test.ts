} from "vitest";
import { build } from "vite";
import path from "node:path";
import VaporCSSPlugin from "../src/index";



async function runVaporCSS(file?: string, options: any = {}) {
  file = file ?? "./fixtures";


  // return { css, js };
}

describe("rollup-plugin", () => {
  it("should transform the vaporcss", async () => {
    await runVaporCSS();
  });
});
