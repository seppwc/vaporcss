import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import vapor from "@vaporcss/plugin/vite";

export default defineConfig({
  plugins: [vapor({ fileName: "vapor.css" }), react()],
  build: {
    outDir: "dist/vite",
    emptyOutDir: true,
  },
});
