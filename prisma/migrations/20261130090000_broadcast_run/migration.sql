-- Сводка прогона /broadcast: подтверждение и защита от повторной отправки.
CREATE TABLE IF NOT EXISTS "BroadcastRun" (
    "id" TEXT NOT NULL,
    "adminId" BIGINT NOT NULL,
    "text" TEXT NOT NULL,
    "recipients" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "sent" INTEGER NOT NULL DEFAULT 0,
    "failed" INTEGER NOT NULL DEFAULT 0,
    "skipped" INTEGER NOT NULL DEFAULT 0,
    "limited" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    CONSTRAINT "BroadcastRun_pkey" PRIMARY KEY ("id")
);
