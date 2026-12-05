CREATE TABLE IF NOT EXISTS "ContactSettings" (
  "id" TEXT NOT NULL DEFAULT 'main',
  "heading" TEXT NOT NULL DEFAULT 'Talk',
  "headingAccent" TEXT NOT NULL DEFAULT 'to us',
  "subheading" TEXT NOT NULL DEFAULT '',
  "phone" TEXT NOT NULL DEFAULT '',
  "whatsapp" TEXT NOT NULL DEFAULT '',
  "email" TEXT NOT NULL DEFAULT '',
  "hours" TEXT NOT NULL DEFAULT '',
  "instagramUrl" TEXT NOT NULL DEFAULT '',
  "linkedinUrl" TEXT NOT NULL DEFAULT '',
  "xUrl" TEXT NOT NULL DEFAULT '',
  "offices" JSONB NOT NULL DEFAULT '[]',
  "mapTitle" TEXT NOT NULL DEFAULT 'Najm Estates office map',
  "mapLatitude" DOUBLE PRECISION,
  "mapLongitude" DOUBLE PRECISION,
  "mapAddress" TEXT NOT NULL DEFAULT '',
  "mapZoom" INTEGER NOT NULL DEFAULT 13,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ContactSettings_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "ContactSettings"
  ADD COLUMN IF NOT EXISTS "whatsapp" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "instagramUrl" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "linkedinUrl" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "xUrl" TEXT NOT NULL DEFAULT '';

ALTER TABLE "ContactSettings"
  ALTER COLUMN "phone" SET DEFAULT '',
  ALTER COLUMN "email" SET DEFAULT '',
  ALTER COLUMN "hours" SET DEFAULT '',
  ALTER COLUMN "mapTitle" SET DEFAULT 'Najm Estates office map';

UPDATE "ContactSettings" SET "phone" = '' WHERE "phone" = '+966 11 000 0000';
UPDATE "ContactSettings" SET "email" = '' WHERE "email" = 'hello@najmestate.sa';
UPDATE "ContactSettings" SET "hours" = ''
WHERE "hours" = 'Sun–Thu 9:00–21:00 · Fri–Sat by appointment';

UPDATE "ContactSettings"
SET "mapLatitude" = NULL, "mapLongitude" = NULL, "mapTitle" = 'Najm Estates office map'
WHERE "mapLatitude" = 24.694 AND "mapLongitude" = 46.685;
