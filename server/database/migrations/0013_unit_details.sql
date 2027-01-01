ALTER TABLE "flats" ADD COLUMN "living_area" double precision DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "flats" ADD COLUMN "kitchen_area" double precision DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "flats" ADD COLUMN "planoplan" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "flats" ADD COLUMN "compass_angle" double precision DEFAULT 0 NOT NULL;--> statement-breakpoint
UPDATE flats f SET
 living_area=coalesce(nullif(p.data->>'area_living','')::double precision,0),
 kitchen_area=coalesce(nullif(p.data->>'area_kitchen','')::double precision,0),
 compass_angle=coalesce(nullif(p.data->>'compass_angle','')::double precision,0),
 planoplan=coalesce(p.data->>'planoplan_code','')
FROM legacy_content p WHERE p.kind='estate_premises' AND f.id=p.source_id;
