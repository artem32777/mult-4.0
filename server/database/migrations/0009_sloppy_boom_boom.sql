CREATE TABLE "estate_completions" (
	"id" integer PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"external_id" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"event_date" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "estate_complexes" (
	"id" integer PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"external_id" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"slug" text DEFAULT '' NOT NULL,
	"floor_min" integer DEFAULT 0 NOT NULL,
	"floor_max" integer DEFAULT 0 NOT NULL,
	"address" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "estate_sections" (
	"id" integer PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"external_id" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"slug" text DEFAULT '' NOT NULL,
	"floor_min" integer DEFAULT 0 NOT NULL,
	"floor_max" integer DEFAULT 0 NOT NULL,
	"building_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "estate_floors" (
	"id" integer PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"external_id" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"building_id" integer NOT NULL,
	"number" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "buildings" ADD COLUMN "completion_id" integer;--> statement-breakpoint
ALTER TABLE "estate_sections" ADD CONSTRAINT "estate_sections_building_id_buildings_id_fk" FOREIGN KEY ("building_id") REFERENCES "public"."buildings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "estate_floors" ADD CONSTRAINT "estate_floors_building_id_buildings_id_fk" FOREIGN KEY ("building_id") REFERENCES "public"."buildings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "complex_title" ON "estate_complexes" USING btree ("title");--> statement-breakpoint
CREATE UNIQUE INDEX "section_title" ON "estate_sections" USING btree ("building_id","title");--> statement-breakpoint
CREATE UNIQUE INDEX "floor_number" ON "estate_floors" USING btree ("building_id","number");--> statement-breakpoint
ALTER TABLE "buildings" ADD CONSTRAINT "buildings_completion_id_estate_completions_id_fk" FOREIGN KEY ("completion_id") REFERENCES "public"."estate_completions"("id") ON DELETE no action ON UPDATE no action;