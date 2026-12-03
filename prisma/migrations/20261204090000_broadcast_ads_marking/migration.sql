-- Маркировка рекламной рассылки: ERID из ОРД и рекламодатель на каждый запуск.
ALTER TABLE "BroadcastRun" ADD COLUMN IF NOT EXISTS "erid" TEXT;
ALTER TABLE "BroadcastRun" ADD COLUMN IF NOT EXISTS "advertiser" TEXT;
