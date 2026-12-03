-- Пульс прогона /broadcast: reaper помечает interrupted молчащие ~15 мин, а не начатые 6 ч назад.
ALTER TABLE "BroadcastRun" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
