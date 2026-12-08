ALTER TABLE "Destination" ADD COLUMN IF NOT EXISTS "countryId" TEXT;
ALTER TABLE "Destination" ADD COLUMN IF NOT EXISTS "cityId" TEXT;

DROP INDEX IF EXISTS "Destination_name_key";
CREATE UNIQUE INDEX IF NOT EXISTS "Destination_cityId_name_key"
  ON "Destination"("cityId", "name");
CREATE INDEX IF NOT EXISTS "Destination_countryId_cityId_idx"
  ON "Destination"("countryId", "cityId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Destination_countryId_fkey') THEN
    ALTER TABLE "Destination" ADD CONSTRAINT "Destination_countryId_fkey"
      FOREIGN KEY ("countryId") REFERENCES "Country"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Destination_cityId_fkey') THEN
    ALTER TABLE "Destination" ADD CONSTRAINT "Destination_cityId_fkey"
      FOREIGN KEY ("cityId") REFERENCES "City"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
