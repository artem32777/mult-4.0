CREATE TABLE "estate_features" (
	"id" integer PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"external_id" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "estate_type_groups" (
	"id" integer PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"external_id" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"type" text NOT NULL,
	"slug" text NOT NULL,
	"living" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "estate_statuses" (
	"id" integer PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"external_id" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"status" text NOT NULL,
	"hide_price" boolean NOT NULL,
	"additional_text" text NOT NULL,
	"color" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "estate_types" (
	"id" integer PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"external_id" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"type_group_id" integer NOT NULL,
	"slug" text NOT NULL,
	"short_title" text NOT NULL,
	"rooms" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "flats" ADD COLUMN "unit_type_id" integer;--> statement-breakpoint
ALTER TABLE "flats" ADD COLUMN "unit_status_id" integer;--> statement-breakpoint
ALTER TABLE "estate_types" ADD CONSTRAINT "estate_types_type_group_id_estate_type_groups_id_fk" FOREIGN KEY ("type_group_id") REFERENCES "public"."estate_type_groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "estate_feature_title" ON "estate_features" USING btree ("title");--> statement-breakpoint
ALTER TABLE "flats" ADD CONSTRAINT "flats_unit_type_id_estate_types_id_fk" FOREIGN KEY ("unit_type_id") REFERENCES "public"."estate_types"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flats" ADD CONSTRAINT "flats_unit_status_id_estate_statuses_id_fk" FOREIGN KEY ("unit_status_id") REFERENCES "public"."estate_statuses"("id") ON DELETE no action ON UPDATE no action;