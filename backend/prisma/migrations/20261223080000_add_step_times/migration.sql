-- AlterTable
ALTER TABLE "public"."digest_deliveries" ADD COLUMN     "researchMs" INTEGER,
ADD COLUMN     "scriptMs" INTEGER,
ADD COLUMN     "voiceMs" INTEGER;
