import { defineConfig } from "drizzle-kit";

// Generates SQL migrations into ./migrations, which Wrangler applies to D1:
//   npm run db:generate      (after editing lib/db/schema.ts)
//   npm run db:migrate:local (local D1)
//   npm run db:migrate:remote (production D1, run manually)
export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./migrations",
  dialect: "sqlite",
});
