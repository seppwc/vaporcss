import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rspack } from "@rspack/core";
import vapor from "@vaporcss/plugin/rspack";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "dist/rspack");

fs.rmSync(outDir, { recursive: true, force: true });

const compiler = rspack({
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
        use: {
          loader: "builtin:swc-loader",
          options: {
            jsc: {
              parser: {
                syntax: "typescript",
                tsx: true,
              },
              transform: {
                react: {
                  runtime: "automatic",
                },
              },
            },
          },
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
