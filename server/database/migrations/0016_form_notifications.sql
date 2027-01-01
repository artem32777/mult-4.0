CREATE TABLE "form_notifications" (
	"form_id" integer PRIMARY KEY NOT NULL,
	"subject" text NOT NULL,
	"recipients" text[] NOT NULL,
	"active" boolean NOT NULL,
	"version" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "mail_delivery" text DEFAULT 'disabled' NOT NULL;