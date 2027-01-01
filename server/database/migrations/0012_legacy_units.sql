INSERT INTO estate_type_groups (id,title,external_id,type,slug,living)
SELECT source_id::int,data->>'title',coalesce(data->>'external_id',''),
 CASE source_id WHEN '1' THEN 'flat' WHEN '2' THEN 'commercial' WHEN '3' THEN 'parking' WHEN '4' THEN 'storage' END,
 coalesce(data->>'slug',''),data->>'living'='1'
FROM legacy_content WHERE kind='estate_premises_type_groups' AND source_id IN ('1','2','3','4');
--> statement-breakpoint
INSERT INTO estate_types (id,title,external_id,type_group_id,slug,short_title,rooms)
SELECT source_id::int,data->>'title',coalesce(data->>'external_id',''),g.id,coalesce(data->>'slug',''),
 coalesce(data->>'short_title',''),coalesce(nullif(data->>'rooms','')::int,0)
FROM legacy_content l JOIN estate_type_groups g ON g.id::text=l.data->>'group_id' WHERE kind='estate_premises_types';
--> statement-breakpoint
INSERT INTO estate_statuses (id,title,external_id,status,hide_price,additional_text,color)
SELECT source_id::int,data->>'title',coalesce(data->>'external_id',''),
 CASE WHEN data->>'code'='RESERVED' THEN 'reserved' WHEN data->>'title'='Продано' THEN 'sold'
 WHEN data->>'title' LIKE 'Свободно%' AND data->>'hide_price'='0' THEN 'available' ELSE 'hidden' END,
 data->>'hide_price'='1',coalesce(data->>'additional_text',''),coalesce(nullif(data->>'color',''),'#000000')
FROM legacy_content WHERE kind='estate_premises_statuses';
--> statement-breakpoint
INSERT INTO estate_features (id,title,external_id,active)
SELECT source_id::int,data->>'title',coalesce(data->>'external_id',''),data->>'active'='1'
FROM legacy_content WHERE kind='estate_premises_features';
--> statement-breakpoint
UPDATE flats f SET unit_type_id=t.id FROM legacy_content p
 JOIN estate_types t ON t.id::text=p.data->>'type_id' JOIN estate_type_groups g ON t.type_group_id=g.id
 WHERE p.kind='estate_premises' AND f.id=p.source_id AND f.type=g.type;
--> statement-breakpoint
UPDATE flats f SET unit_status_id=s.id FROM legacy_content p
 JOIN estate_statuses s ON s.id::text=p.data->>'status_id'
 WHERE p.kind='estate_premises' AND f.id=p.source_id AND f.status=s.status;
