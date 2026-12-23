import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rolldown } from "rolldown";
import vapor from "@vaporcss/plugin/rolldown";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "dist/rolldown");

fs.rmSync(outDir, { recursive: true, force: true });

const bundle = await rolldown({
  input: path.join(rootDir, "src/main.tsx"),
  plugins: [vapor({ fileName: "vapor.css" })],
  transform: {
    define: {
      "process.env.NODE_ENV": JSON.stringify("production"),
    },
  },
});

await bundle.write({
  dir: outDir,
  format: "esm",
  entryFileNames: "bundle.js",
});
await bundle.close();
