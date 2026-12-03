-- Курсор продолжения прерванной рассылки (/broadcast_resume).
ALTER TABLE "BroadcastRun" ADD COLUMN IF NOT EXISTS "cursor" BIGINT;
