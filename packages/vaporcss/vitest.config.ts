import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "vaporcss",
    environment: "node",
    typecheck: { enabled: true },
  },
});
