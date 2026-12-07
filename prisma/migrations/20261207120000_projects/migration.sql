CREATE TABLE "Project" (
  "id" TEXT NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "city" VARCHAR(120) NOT NULL DEFAULT '',
  "image" TEXT,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "featured" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Listing" ADD COLUMN "projectId" TEXT;

CREATE INDEX "Project_published_featured_sortOrder_idx" ON "Project"("published", "featured", "sortOrder");
CREATE INDEX "Listing_projectId_idx" ON "Listing"("projectId");

ALTER TABLE "Listing" ADD CONSTRAINT "Listing_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;
