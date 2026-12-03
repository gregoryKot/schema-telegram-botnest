-- Отдельное согласие на рекламные рассылки и тип рассылки (служебная/рекламная).
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "adsConsentAt" TIMESTAMP(3);
ALTER TABLE "BroadcastRun" ADD COLUMN IF NOT EXISTS "kind" TEXT NOT NULL DEFAULT 'service';
