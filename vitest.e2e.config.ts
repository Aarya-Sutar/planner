import { defineConfig } from "vitest/config";
/* Real Chrome against a built copy that talks to the test database. Run with: npm run test:e2e */
export default defineConfig({ resolve: { alias: { "@": new URL("./src", import.meta.url).pathname.replace(/^\/([A-Z]:)/i, "$1") } }, test: { include: ["tests/e2e/*.test.ts"], testTimeout: 60000, hookTimeout: 90000 } });
