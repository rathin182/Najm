ALTER TABLE "Listing"
  ADD COLUMN IF NOT EXISTS "currencyCode" VARCHAR(3) NOT NULL DEFAULT 'SAR';

UPDATE "Listing" AS listing
SET
  "state" = country."name",
  "city" = city."name",
  "currencyCode" = country."currencyCode"
FROM "Location" AS location
JOIN "Country" AS country ON country."id" = location."countryId"
JOIN "City" AS city ON city."id" = location."cityId"
WHERE listing."locationId" = location."id";
