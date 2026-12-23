import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import vapor from "@vaporcss/plugin/esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "dist/esbuild");

fs.rmSync(outDir, { recursive: true, force: true });

await build({
  entryPoints: [path.join(rootDir, "src/main.tsx")],
  bundle: true,
  format: "esm",
  jsx: "automatic",
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  outfile: path.join(outDir, "bundle.js"),
  plugins: [vapor()],
});
