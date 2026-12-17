-- CreateTable
CREATE TABLE "AiUsageReservation" (
    "id" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "amountUsd" DECIMAL(10,6) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "inputTokens" BIGINT NOT NULL DEFAULT 0,
    "outputTokens" BIGINT NOT NULL DEFAULT 0,
    "actualCost" DECIMAL(10,6),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiUsageReservation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AiUsageReservation_day_status_idx" ON "AiUsageReservation"("day", "status");

-- CreateIndex
CREATE INDEX "AiUsageReservation_status_createdAt_idx" ON "AiUsageReservation"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "AiUsageReservation" ADD CONSTRAINT "AiUsageReservation_day_fkey" FOREIGN KEY ("day") REFERENCES "AiUsageDaily"("day") ON DELETE RESTRICT ON UPDATE CASCADE;
