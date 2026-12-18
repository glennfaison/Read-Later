import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEnvironment } from "./env";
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

  const { DATABASE_URL } = getEnvironment();
  if (!DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured.");
  }

  const client = postgres(DATABASE_URL, { max: 1, prepare: false });
  const db = drizzle(client, { schema });
  globalForDatabase.timedMessageDatabase = { client, db };
  return db;
}
