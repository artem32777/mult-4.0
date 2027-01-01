-- Disambiguate repeated titles in imports made before publication links were supported.
WITH source AS (
  SELECT data->>'slug' AS slug, data->>'active_date_finish' AS finish,
         coalesce(nullif(data->>'publish_date_start',''), nullif(data->>'publish_date',''), data->>'created_at') AS published,
         trim(regexp_replace(replace(replace(replace(regexp_replace(data->>'title','<[^>]*>',' ','g'),
           '&nbsp;', ' '), chr(160), ' '), '&amp;', '&'), '[[:space:]]+', ' ', 'g')) AS title
    FROM legacy_content WHERE kind = 'news_elements' AND data->>'slug' ~ '^[A-Za-z0-9_-]{1,200}$'
), matches AS (
  SELECT n.id, s.slug, s.finish, count(*) OVER (PARTITION BY n.id) AS by_id,
         count(*) OVER (PARTITION BY s.slug) AS by_slug
  FROM news n JOIN source s ON n.title = s.title
   AND to_char(n.publish_at AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI:SS') = s.published
  WHERE n.version = 1 AND n.slug IS NULL AND NOT EXISTS (SELECT 1 FROM news other WHERE other.slug=s.slug)
)
UPDATE news SET slug = matches.slug, expire_at = nullif(matches.finish, '')::timestamp AT TIME ZONE 'UTC'
FROM matches WHERE news.id = matches.id AND by_id = 1 AND by_slug = 1;
