CREATE TABLE "timed_messages" (
	"id" varchar(32) PRIMARY KEY NOT NULL,
	"management_token_hash" varchar(64) NOT NULL,
	"ciphertext" text,
	"iv" varchar(32),
	"unlock_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"attachments" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"ready" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "timed_messages_expiration_idx" ON "timed_messages" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "timed_messages_pending_idx" ON "timed_messages" USING btree ("ready","created_at");