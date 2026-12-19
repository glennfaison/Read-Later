import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getDatabaseUrl, getEnvironment } from "./env";
import * as schema from "./schema";

type Database = PostgresJsDatabase<typeof schema>;

type DatabaseConnection = {
  client: ReturnType<typeof postgres>;
  db: Database;
};

const globalForDatabase = globalThis as typeof globalThis & {
  timedMessageDatabase?: DatabaseConnection;
};

export function getDatabase(): Database {
  if (globalForDatabase.timedMessageDatabase) {
    return globalForDatabase.timedMessageDatabase.db;
  }

  const databaseUrl = getDatabaseUrl(getEnvironment());
  if (!databaseUrl) {
    throw new Error("DATABASE_URL or POSTGRES_URL is not configured.");
  }

  const client = postgres(databaseUrl, { max: 1, prepare: false });
  const db = drizzle(client, { schema });
  globalForDatabase.timedMessageDatabase = { client, db };
  return db;
}
