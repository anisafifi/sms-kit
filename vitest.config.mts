import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Every test runs twice: once on Node, once on an edge runtime.
    projects: ["node", "edge-runtime"].map((environment) => ({
      test: { name: environment, environment, include: ["tests/**/*.test.ts"] },
    })),
  },
});
