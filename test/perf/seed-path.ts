// Путь клиента в синтетике: путь у каждой активной пары основной синтетики,
// фаз — от 8 до 20 по рангу клиента у терапевта. Читает его сценарий
// therapist-path и client-path (scenarios-path.ts); показан клиенту каждый путь. Пункты плана — по 12 на пару, у части адрес справочника
// (сценарий concept-index), у части старый источник или никакого.
import { PERF_ID_BASE as B, PERF_PROFILE as P } from './seed-profile';

type Steps = Record<string, string | string[]>;

/** Читают связи из TherapyRelation — волна AFTER сидера (seed.ts). */
export const PATH_AFTER = [
  'TherapyPath',
  'TherapyPathPhase',
  'TherapyPlanItem',
];

/**
 * Путь и его фазы — одной вставкой: фазам нужен id пути, а таблицы одной волны
 * сидер пишет параллельно. Фазы лежат в куче вперемешку, как пишутся на проде.
 */
export function withPathContour(a: string, steps: Steps): Steps {
  steps.TherapyPath = []; // строки пишет вставка фаз; ключ — ради VACUUM ANALYZE
  steps.TherapyPathPhase = `WITH paths AS (
  INSERT INTO "TherapyPath"("therapistId","clientId","startDate","templateId","shownToClient","updatedAt")
  SELECT "therapistId", "clientId",
    to_char((${a}::date - (30 + "clientId" % 300)::int)::timestamp, 'YYYY-MM-DD'), 'general', TRUE, CURRENT_TIMESTAMP
  FROM "TherapyRelation"
  WHERE "status" = 'active' AND "therapistId" BETWEEN ${B + 1} AND ${B + P.therapists}
  RETURNING "id", ("clientId" * 7 + "therapistId" * 3) % 50 AS rk
)
INSERT INTO "TherapyPathPhase"("pathId","position","name","goal","weeks","updatedAt")
SELECT paths."id", n.n, 'perf phase ' || n.n, 'perf goal', 4 + n.n % 9, CURRENT_TIMESTAMP
FROM paths CROSS JOIN LATERAL generate_series(0, 7 + paths.rk % 13) n(n)
ORDER BY n.n, paths."id"`;
  // updatedAt — NOT NULL без DEFAULT (ловушка @updatedAt).
  steps.TherapyPlanItem = `INSERT INTO "TherapyPlanItem"("therapistId","clientId","rubric","text","status","position","sourceAddress","sourceKind","sourceId","sourceField","updatedAt")
SELECT r."therapistId", r."clientId", 'cognitive', 'perf plan ' || n.n,
  CASE WHEN n.n % 5 = 0 THEN 'dropped' ELSE 'planned' END, n.n,
  CASE WHEN n.n % 3 = 0 THEN 'mode:vulnerable_child/cognitive' END,
  CASE WHEN n.n % 3 = 1 THEN 'technique' END,
  CASE WHEN n.n % 3 = 1 THEN 'chairwork' END,
  CASE WHEN n.n % 3 = 1 THEN 'when' END, CURRENT_TIMESTAMP
FROM "TherapyRelation" r CROSS JOIN generate_series(0, 11) n(n)
WHERE r."status" = 'active' AND r."therapistId" BETWEEN ${B + 1} AND ${B + P.therapists}
ORDER BY n.n, r."clientId"`;
  return steps;
}
