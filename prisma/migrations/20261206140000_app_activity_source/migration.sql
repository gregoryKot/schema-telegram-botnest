-- Откуда засчитан заход: открытие сайта/мини-аппа ('app') или действие в боте ('bot').
ALTER TABLE "AppActivity" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'app';
