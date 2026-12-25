-- AlterTable
ALTER TABLE "public"."digests" ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'english',
ADD COLUMN     "mood" TEXT NOT NULL DEFAULT 'news',
ADD COLUMN     "hosts" TEXT NOT NULL DEFAULT 'classic';
