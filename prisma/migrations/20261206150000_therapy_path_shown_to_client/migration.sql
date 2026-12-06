-- Путь клиента: терапевт показывает клиенту фазы и «мы здесь» (#1522); по умолчанию путь скрыт.
ALTER TABLE "TherapyPath" ADD COLUMN IF NOT EXISTS "shownToClient" BOOLEAN NOT NULL DEFAULT false;
