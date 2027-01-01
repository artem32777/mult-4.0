CREATE TABLE "legacy_content" (
	"kind" text NOT NULL,
	"source_id" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "flats" ADD COLUMN "type" text DEFAULT 'flat' NOT NULL;--> statement-breakpoint
ALTER TABLE "flats" ADD COLUMN "number" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "flats" ADD COLUMN "external_id" text;--> statement-breakpoint
CREATE UNIQUE INDEX "legacy_row" ON "legacy_content" USING btree ("kind","source_id");