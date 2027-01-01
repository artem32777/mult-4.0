CREATE TABLE "entry_media" (
	"entry_id" integer NOT NULL,
	"media_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "buildings" (
	"id" integer PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"complex" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"version" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_changes" (
	"id" serial PRIMARY KEY NOT NULL,
	"actor" text NOT NULL,
	"resource" text NOT NULL,
	"record" text NOT NULL,
	"action" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"key" text,
	"data" jsonb NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"position" integer DEFAULT 100 NOT NULL,
	"version" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "flats" (
	"id" text PRIMARY KEY NOT NULL,
	"building_id" integer NOT NULL,
	"section" text DEFAULT '' NOT NULL,
	"floor" integer NOT NULL,
	"rooms" integer NOT NULL,
	"title" text NOT NULL,
	"image" text NOT NULL,
	"cover" uuid,
	"area" double precision NOT NULL,
	"price" double precision NOT NULL,
	"features" text[] NOT NULL,
	"status" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"version" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "entry_media" ADD CONSTRAINT "entry_media_entry_id_site_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."site_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_media" ADD CONSTRAINT "entry_media_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flats" ADD CONSTRAINT "flats_building_id_buildings_id_fk" FOREIGN KEY ("building_id") REFERENCES "public"."buildings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flats" ADD CONSTRAINT "flats_cover_media_id_fk" FOREIGN KEY ("cover") REFERENCES "public"."media"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "entry_attachment" ON "entry_media" USING btree ("media_id","entry_id");--> statement-breakpoint
CREATE UNIQUE INDEX "entry_key" ON "site_entries" USING btree ("kind","key");--> statement-breakpoint
CREATE INDEX "entry_order" ON "site_entries" USING btree ("kind","active","position");--> statement-breakpoint
CREATE INDEX "flat_selector" ON "flats" USING btree ("status","building_id","rooms","floor");--> statement-breakpoint
CREATE INDEX "flat_price" ON "flats" USING btree ("price");--> statement-breakpoint
CREATE INDEX "lead_date" ON "leads" USING btree ("created_at");