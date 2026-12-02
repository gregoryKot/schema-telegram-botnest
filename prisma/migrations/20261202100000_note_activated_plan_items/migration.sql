-- Заметка сессии помнит, какие пункты плана перевела planned → active: удаление
-- заметки возвращает ровно их (note-plan-link.ts). Миграция идемпотентна.
ALTER TABLE "TherapistNote" ADD COLUMN IF NOT EXISTS "activatedPlanItemIds" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[];
