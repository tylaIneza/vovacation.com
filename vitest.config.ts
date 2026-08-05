import { defineConfig, configDefaults } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    globals: true,
    // Vitest's default include glob matches *.spec.ts too, which picks up
    // the Playwright suite in e2e/ — those use @playwright/test's own
    // test.describe/test, incompatible with Vitest's runner (see
    // README's Testing section for why they're a separate suite/command).
    exclude: [...configDefaults.exclude, "**/e2e/**"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
