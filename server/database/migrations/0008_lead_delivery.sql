ALTER TABLE "leads" ADD COLUMN "delivery" text DEFAULT 'disabled' NOT NULL;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "remote_id" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "http_status" integer;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "source" text DEFAULT '' NOT NULL;