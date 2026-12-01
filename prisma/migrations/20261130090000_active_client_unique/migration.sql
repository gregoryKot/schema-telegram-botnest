-- «Один активный терапевт на клиента» (аудит 2026-11-29, Т1): проверка «другой
-- терапевт» и захват кода были разными запросами, две вкладки с кодами двух
-- терапевтов проходили обе. Инвариант уходит в индекс.
-- 1. Существующие дубли: остаётся связь с действующим терапевтом (role THERAPIST),
--    при равенстве — ранняя (минимальный id). Остальные завершаются как при
--    обычном отключении клиента (`ended`, `client_left`); данные терапевта не удаляются. Повторный прогон дублей не находит.
-- 2. Обычный CREATE INDEX, не CONCURRENTLY (миграция в транзакции).
WITH act AS (
  SELECT r."id", r."clientId", (u."role" = 'THERAPIST') AS cur
  FROM "TherapyRelation" r
  JOIN "User" u ON u."id" = r."therapistId"
  WHERE r."status" = 'active' AND r."clientId" IS NOT NULL
)
UPDATE "TherapyRelation" t
SET "status" = 'ended', "endedAt" = now(), "endReason" = 'client_left'
FROM act a
WHERE t."id" = a."id"
  AND EXISTS (
    SELECT 1 FROM act b
    WHERE b."clientId" = a."clientId" AND b."id" <> a."id"
      AND ((b.cur AND NOT a.cur) OR (b.cur = a.cur AND b."id" < a."id"))
  );

CREATE UNIQUE INDEX IF NOT EXISTS "TherapyRelation_active_clientId_key"
  ON "TherapyRelation" ("clientId")
  WHERE "status" = 'active' AND "clientId" IS NOT NULL;
