-- CreateTable
CREATE TABLE "public"."kept_months" (
    "person" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "tokens" INTEGER NOT NULL,

    CONSTRAINT "kept_months_pkey" PRIMARY KEY ("person")
);
