-- AlterTable
ALTER TABLE "public"."digests" ADD COLUMN "waitUntil" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "public"."digest_deliveries" ADD COLUMN "emailAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "digest_deliveries_emailAt_idx" ON "public"."digest_deliveries"("emailAt");
