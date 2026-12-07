-- Сценарий concept-index (src/therapy/concept-index.service.ts): пункты плана с источником
-- шли по (therapistId, clientId, position) и дочитывали каждую строку из кучи — пункты пары
-- лежат вразброс, страниц стало в 7 раз больше. Частичный покрывающий индекс: в нём лишь
-- пункты с источником, и все колонки запроса — Index Only Scan без кучи. Prisma частичные
-- индексы не описывает — он живёт здесь (как ScheduledNotification_due_sendAt_idx), в
-- schema.prisma — комментарий. Обычный CREATE INDEX, не CONCURRENTLY. Идемпотентна.
CREATE INDEX IF NOT EXISTS "TherapyPlanItem_source_idx"
  ON "TherapyPlanItem" ("therapistId", "clientId", "status", "sourceAddress", "sourceKind", "sourceId", "sourceField", "id")
  WHERE "sourceAddress" IS NOT NULL OR "sourceKind" IS NOT NULL;
