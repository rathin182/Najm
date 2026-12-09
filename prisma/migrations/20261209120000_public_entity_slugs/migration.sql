ALTER TABLE "Project" ADD COLUMN "slug" TEXT;
WITH bases AS (
  SELECT "id", COALESCE(NULLIF(trim(both '-' from regexp_replace(lower("name"), '[^a-z0-9]+', '-', 'g')), ''), 'project') AS base
  FROM "Project"
), counts AS (
  SELECT base, count(*) AS total FROM bases GROUP BY base
)
UPDATE "Project" p
SET "slug" = CASE WHEN c.total > 1 THEN b.base || '-' || right(p."id", 6) ELSE b.base END
FROM bases b JOIN counts c USING (base)
WHERE p."id" = b."id";
ALTER TABLE "Project" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "Project_slug_key" ON "Project"("slug");

ALTER TABLE "Destination" ADD COLUMN "slug" TEXT;
WITH bases AS (
  SELECT "id", COALESCE(NULLIF(trim(both '-' from regexp_replace(lower("name"), '[^a-z0-9]+', '-', 'g')), ''), 'destination') AS base
  FROM "Destination"
), counts AS (
  SELECT base, count(*) AS total FROM bases GROUP BY base
)
UPDATE "Destination" d
SET "slug" = CASE WHEN c.total > 1 THEN b.base || '-' || right(d."id", 6) ELSE b.base END
FROM bases b JOIN counts c USING (base)
WHERE d."id" = b."id";
ALTER TABLE "Destination" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "Destination_slug_key" ON "Destination"("slug");
