import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve("src") } },
  test: { env: { CAD_DATA_DIR: "memory://" }, testTimeout: 30_000 },
});
