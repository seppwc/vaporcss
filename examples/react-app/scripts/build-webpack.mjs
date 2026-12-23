import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import webpack from "webpack";
import vapor from "@vaporcss/plugin/webpack";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "dist/webpack");

fs.rmSync(outDir, { recursive: true, force: true });

const compiler = webpack({
  mode: "production",
  entry: path.join(rootDir, "src/main.tsx"),
  output: {
    path: outDir,
    filename: "bundle.js",
  },
  resolve: {
    extensions: [".tsx", ".ts", ".js", ".jsx"],
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        exclude: /node_modules/,
        loader: "esbuild-loader",
        options: {
          target: "es2020",
          jsx: "automatic",
        },
      },
    ],
  },
  plugins: [vapor()],
});

await new Promise((resolve, reject) => {
  compiler.run((err, stats) => {
    if (err) {
      reject(err);
      return;
    }
    if (stats?.hasErrors()) {
      reject(new Error(stats.toString("errors-only")));
      return;
    }
    compiler.close((closeErr) => {
      if (closeErr) reject(closeErr);
      else resolve();
    });
  });
});
