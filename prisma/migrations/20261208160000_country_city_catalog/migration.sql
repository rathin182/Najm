CREATE TABLE IF NOT EXISTS "Country" (
  "id" TEXT NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "countryCode" VARCHAR(3) NOT NULL,
  "currencyCode" VARCHAR(3) NOT NULL,
  "image" TEXT,
  "featured" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Country_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Country" ALTER COLUMN "countryCode" TYPE VARCHAR(3);

CREATE TABLE IF NOT EXISTS "City" (
  "id" TEXT NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "countryId" TEXT NOT NULL,
  "image" TEXT,
  "featured" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "City_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "City" DROP COLUMN IF EXISTS "latitude";
ALTER TABLE "City" DROP COLUMN IF EXISTS "longitude";

CREATE UNIQUE INDEX IF NOT EXISTS "Country_name_key" ON "Country"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "Country_countryCode_key" ON "Country"("countryCode");
CREATE INDEX IF NOT EXISTS "Country_featured_name_idx" ON "Country"("featured", "name");
CREATE UNIQUE INDEX IF NOT EXISTS "City_countryId_name_key" ON "City"("countryId", "name");
CREATE INDEX IF NOT EXISTS "City_countryId_featured_name_idx" ON "City"("countryId", "featured", "name");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'City_countryId_fkey'
  ) THEN
    ALTER TABLE "City" ADD CONSTRAINT "City_countryId_fkey"
      FOREIGN KEY ("countryId") REFERENCES "Country"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
