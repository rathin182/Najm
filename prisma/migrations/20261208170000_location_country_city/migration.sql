ALTER TABLE "Location" ADD COLUMN IF NOT EXISTS "countryId" TEXT;
ALTER TABLE "Location" ADD COLUMN IF NOT EXISTS "cityId" TEXT;

CREATE INDEX IF NOT EXISTS "Location_countryId_cityId_idx" ON "Location"("countryId", "cityId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Location_countryId_fkey') THEN
    ALTER TABLE "Location" ADD CONSTRAINT "Location_countryId_fkey"
      FOREIGN KEY ("countryId") REFERENCES "Country"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Location_cityId_fkey') THEN
    ALTER TABLE "Location" ADD CONSTRAINT "Location_cityId_fkey"
      FOREIGN KEY ("cityId") REFERENCES "City"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
