-- Заметка сессии помнит, какие пункты плана создала из техник «Что делали»: удаление
-- заметки убирает их (note-plan-link.ts). Миграция идемпотентна.
ALTER TABLE "TherapistNote" ADD COLUMN IF NOT EXISTS "createdPlanItemIds" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[];
