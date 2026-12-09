ALTER TABLE "Project"
  ADD COLUMN "countryId" TEXT,
  ADD COLUMN "cityId" TEXT,
  ADD COLUMN "locationId" TEXT;

CREATE INDEX "Project_countryId_cityId_idx" ON "Project"("countryId", "cityId");
CREATE INDEX "Project_locationId_idx" ON "Project"("locationId");

ALTER TABLE "Project"
  ADD CONSTRAINT "Project_countryId_fkey"
    FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "Project_cityId_fkey"
    FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "Project_locationId_fkey"
    FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;
