-- AlterTable
ALTER TABLE "sessions" ADD COLUMN     "replacesId" TEXT;

-- CreateIndex
CREATE INDEX "sessions_replacesId_idx" ON "sessions"("replacesId");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_replacesId_fkey" FOREIGN KEY ("replacesId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

