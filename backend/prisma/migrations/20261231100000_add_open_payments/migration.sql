-- CreateTable
CREATE TABLE "public"."open_payments" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "person" TEXT,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "tokens" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "open_payments_pkey" PRIMARY KEY ("id")
);
