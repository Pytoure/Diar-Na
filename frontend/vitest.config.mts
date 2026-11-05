import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: { environment: "node", include: ["test/**/*.test.ts"], env: { AUTH_SECRET: "test-secret-test-secret-test-secret-1234", MONGODB_URI: "mongodb://test" } },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname),
      "server-only": path.resolve(import.meta.dirname, "test/stubs/server-only.ts"),
    },
  },
});
