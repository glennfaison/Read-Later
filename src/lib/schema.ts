import {
  boolean,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export type StoredAttachment = {
  id: string;
  objectKey: string;
  encryptedSize: number;
};

export const timedMessages = pgTable(
  "timed_messages",
  {
    id: varchar("id", { length: 32 }).primaryKey(),
    managementTokenHash: varchar("management_token_hash", { length: 64 }).notNull(),
    ciphertext: text("ciphertext"),
    iv: varchar("iv", { length: 32 }),
    unlockAt: timestamp("unlock_at", { withTimezone: true, mode: "date" }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
    attachments: jsonb("attachments").$type<StoredAttachment[]>().notNull().default([]),
    ready: boolean("ready").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("timed_messages_expiration_idx").on(table.expiresAt),
    index("timed_messages_pending_idx").on(table.ready, table.createdAt),
  ],
);
