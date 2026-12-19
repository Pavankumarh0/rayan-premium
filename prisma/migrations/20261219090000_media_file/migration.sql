-- Uploaded images, stored in the existing database instead of a separate
-- storage service. Additive only: a new table, nothing existing is touched.
CREATE TABLE "MediaFile" (
    "id" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MediaFile_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MediaFile_createdAt_idx" ON "MediaFile"("createdAt");
