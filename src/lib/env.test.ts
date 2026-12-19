import { describe, expect, it } from "vitest";
import { getDatabaseUrl, getMigrationDatabaseUrl } from "./env";

describe("database connection URL selection", () => {
  it("uses DATABASE_URL before the Vercel Neon POSTGRES_URL fallback", () => {
    expect(
      getDatabaseUrl({
        DATABASE_URL: "postgres://primary.example/db",
        POSTGRES_URL: "postgres://fallback.example/db",
      }),
    ).toBe("postgres://primary.example/db");
  });

  it("uses POSTGRES_URL when DATABASE_URL is absent", () => {
    expect(
      getDatabaseUrl({ POSTGRES_URL: "postgres://fallback.example/db" }),
    ).toBe("postgres://fallback.example/db");
  });

  it("prefers the unpooled URL for migrations", () => {
    expect(
      getMigrationDatabaseUrl({
        DATABASE_URL_UNPOOLED: "postgres://direct.example/db",
        DATABASE_URL: "postgres://primary.example/db",
        POSTGRES_URL: "postgres://fallback.example/db",
      }),
    ).toBe("postgres://direct.example/db");
  });
});
