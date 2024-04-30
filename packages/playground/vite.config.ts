import { defineConfig } from "vite";
import React from "@vitejs/plugin-react";
import VaporCss from "./plugin";
import Inspect from "vite-plugin-inspect";

// https://vitejs.dev/config/
export default defineConfig({
  server: { port: 3001 },
  plugins: [
    Inspect({ build: true, outputDir: ".vite-inspect" }),
    React(),
    VaporCss(),
  ],
});
