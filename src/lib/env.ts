import { z } from "zod";

const environmentSchema = z.object({
  DATABASE_URL: z.string().url().optional(),
  DATABASE_URL_UNPOOLED: z.string().url().optional(),
  POSTGRES_URL: z.string().url().optional(),
  STORAGE_PROVIDER: z.enum(["s3", "vercel-blob"]).default("s3"),
  S3_ENDPOINT: z.string().url().optional(),
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_FORCE_PATH_STYLE: z.enum(["true", "false"]).default("false"),
  BLOB_STORE_ID: z.string().optional(),
  VERCEL_OIDC_TOKEN: z.string().optional(),
  CRON_SECRET: z.string().optional(),
});

type DatabaseEnvironment = Pick<
  z.infer<typeof environmentSchema>,
  "DATABASE_URL" | "DATABASE_URL_UNPOOLED" | "POSTGRES_URL"
>;

export function getEnvironment() {
  return environmentSchema.parse(process.env);
}

export function getDatabaseUrl(environment: DatabaseEnvironment) {
  return environment.DATABASE_URL ?? environment.POSTGRES_URL;
}

export function getMigrationDatabaseUrl(environment: DatabaseEnvironment) {
  return (
    environment.DATABASE_URL_UNPOOLED ??
    environment.DATABASE_URL ??
    environment.POSTGRES_URL
  );
}
