import "dotenv/config";
import { defineConfig } from "drizzle-kit";
import { getMigrationDatabaseUrl } from "./src/lib/env";

const databaseUrl = getMigrationDatabaseUrl({
  DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED,
  DATABASE_URL: process.env.DATABASE_URL,
  POSTGRES_URL: process.env.POSTGRES_URL,
});
if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL_UNPOOLED, DATABASE_URL, or POSTGRES_URL is required for database operations.",
  );
}

export default defineConfig({
  schema: "./src/lib/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: databaseUrl },
});
