-- Пункты плана, отмеченные сделанными записью сессии: удаление записи снимает отметку
-- (note-plan-link.ts). Миграция идемпотентна.
ALTER TABLE "TherapistNote" ADD COLUMN IF NOT EXISTS "completedPlanItemIds" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[];
