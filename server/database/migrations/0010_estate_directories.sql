INSERT INTO estate_complexes (id,title,active,external_id,slug,floor_min,floor_max,address)
SELECT source_id::int,data->>'title',data->>'active'='1',coalesce(data->>'external_id',''),
 coalesce(data->>'slug',''),coalesce(nullif(data->>'floor_min','')::int,0),coalesce(nullif(data->>'floor_max','')::int,0),coalesce(data->>'address','')
FROM legacy_content l WHERE kind='estate_complexes';
--> statement-breakpoint
INSERT INTO estate_completions (id,title,active,external_id,event_date)
SELECT source_id::int,data->>'title',data->>'active'='1',coalesce(data->>'external_id',''),
 coalesce(data->>'event_date','')
FROM legacy_content l WHERE kind='estate_completions';
--> statement-breakpoint
INSERT INTO estate_sections (id,title,active,external_id,slug,floor_min,floor_max,building_id)
SELECT source_id::int,data->>'title',data->>'active'='1',coalesce(data->>'external_id',''),
 coalesce(data->>'slug',''),coalesce(nullif(data->>'floor_min','')::int,0),coalesce(nullif(data->>'floor_max','')::int,0),b.id
FROM legacy_content l JOIN buildings b ON b.id::text=l.data->>'building_id' WHERE kind='estate_sections';
--> statement-breakpoint
INSERT INTO estate_floors (id,title,active,external_id,number,building_id)
SELECT source_id::int,data->>'title',data->>'active'='1',coalesce(data->>'external_id',''),
 coalesce(nullif(data->>'number','')::int,0),b.id
FROM legacy_content l JOIN buildings b ON b.id::text=l.data->>'building_id' WHERE kind='estate_floors';
--> statement-breakpoint
UPDATE buildings b SET completion_id=c.id FROM legacy_content l JOIN estate_completions c ON c.id::text=l.data->>'completion_id'
WHERE l.kind='estate_buildings' AND l.source_id=b.id::text;
