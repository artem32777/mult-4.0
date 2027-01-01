ALTER TABLE "news" ADD COLUMN "slug" text;--> statement-breakpoint
ALTER TABLE "news" ADD COLUMN "expire_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "news" ADD CONSTRAINT "news_slug_unique" UNIQUE("slug");--> statement-breakpoint
-- Earlier imports stored normalized titles. Only match unedited, unambiguous rows.
WITH matches AS (
  SELECT n.id, r.data->>'slug' AS slug, r.data->>'active_date_finish' AS finish,
         count(*) OVER (PARTITION BY n.id) AS by_id,
         count(*) OVER (PARTITION BY r.data->>'slug') AS by_slug
  FROM news n JOIN legacy_content r ON r.kind = 'news_elements'
   AND n.title = trim(regexp_replace(replace(replace(replace(r.data->>'title', '&nbsp;', ' '), chr(160), ' '), '&amp;', '&'), '[[:space:]]+', ' ', 'g'))
  WHERE n.version = 1 AND r.data->>'slug' ~ '^[A-Za-z0-9_-]{1,200}$'
)
UPDATE news SET slug = matches.slug,
 expire_at = NULLIF(matches.finish, '')::timestamp AT TIME ZONE 'UTC'
FROM matches WHERE news.id = matches.id AND by_id = 1 AND by_slug = 1;
