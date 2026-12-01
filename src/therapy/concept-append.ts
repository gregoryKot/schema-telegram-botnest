// «Дописать в концептуализацию с холста» (#963): холст шлёт режимы, схемы и линии, которые
// терапевт поставил на карту. Только добавление: сервер объединяет с лежащим в полях и
// ничего не удаляет; полного тела холст не шлёт, поэтому автосохранение вкладки и холст
// не перетирают друг друга. Связи — в concept-append-links.ts.
import type { PrismaService } from '../prisma/prisma.service';
import { inSerializableTx } from '../prisma/serializable-retry';
import type { TherapyRelationsService } from './therapy-relations.service';
import {
  conceptView,
  encryptConceptFields,
  writeConceptWithHistory,
} from './concept-store';
import { conceptStale } from './concept-save';
import { CONCEPT_SCHEMA_IDS_MAX } from '../utils/text-limits';
import {
  CONCEPT_CONCERN_IDS_MAX,
  CONCEPT_MODE_IDS_MAX,
} from './dto/conceptualization.dto';
import {
  mergeModeLinks,
  mergeSchemaLinks,
  union,
} from './concept-append-links';
import {
  currentState,
  type ConceptAppendInput,
  type ConceptAppendState,
} from './concept-append-state';

export type { ConceptAppendInput, ConceptAppendState };

/**
 * Чистое объединение: запросы — как есть; режимы и схемы связей — и в общие списки (потолки ConceptualizationDto).
 * Возвращает только изменившиеся поля — пустой объект значит «писать нечего».
 */
export function mergeConceptAppend(
  cur: ConceptAppendState,
  add: ConceptAppendInput,
): Partial<ConceptAppendState> {
  const links = add.modeLinks ?? [];
  const modeIds = union(
    cur.modeIds,
    [...(add.modeIds ?? []), ...links.map((l) => l.modeId)],
    CONCEPT_MODE_IDS_MAX,
  );
  const addSchemas = [
    ...(add.schemaIds ?? []),
    ...links.flatMap((l) => l.schemaIds),
    ...(add.schemaLinks ?? []).map((l) => l.schemaId),
  ];
  const schemaIds = union(cur.schemaIds, addSchemas, CONCEPT_SCHEMA_IDS_MAX);
  const concernIds = union(
    cur.concernIds,
    add.concernIds ?? [],
    CONCEPT_CONCERN_IDS_MAX,
  );
  const modeLinks = mergeModeLinks(cur.modeLinks, links);
  const schemaLinks = mergeSchemaLinks(cur.schemaLinks, add.schemaLinks);
  const patch: Partial<ConceptAppendState> = {};
  if (modeIds.length !== cur.modeIds.length) patch.modeIds = modeIds;
  if (schemaIds.length !== cur.schemaIds.length) patch.schemaIds = schemaIds;
  if (concernIds.length !== cur.concernIds.length)
    patch.concernIds = concernIds;
  if (modeLinks !== cur.modeLinks) patch.modeLinks = modeLinks;
  if (schemaLinks !== cur.schemaLinks) patch.schemaLinks = schemaLinks;
  return patch;
}

/**
 * Проверяет связь с клиентом (чужому — 'No active relation'), затем читает
 * строку, объединяет и пишет в одной транзакции (правило №4: read-modify-
 * write). Писать нечего — ни записи, ни снимка истории: ответ — текущая
 * концептуализация (null, если её ещё нет).
 */
export function appendToConcept(
  deps: ConceptPatchDeps,
  key: { therapistId: bigint; clientId: bigint },
  add: ConceptAppendInput,
  nowMs = Date.now(),
) {
  return patchConceptLists(
    deps,
    key,
    (cur) => mergeConceptAppend(cur, add),
    nowMs,
  );
}

export type ConceptPatchDeps = {
  prisma: PrismaService;
  relations: TherapyRelationsService;
};

/** Общая запись дописывания и снятия (concept-remove.ts): связь, Serializable, снимок истории. */
export async function patchConceptLists(
  deps: ConceptPatchDeps,
  key: { therapistId: bigint; clientId: bigint },
  compute: (cur: ConceptAppendState) => Partial<ConceptAppendState>,
  nowMs: number,
) {
  await deps.relations.assertHasClient(key.therapistId, key.clientId);
  // Serializable: сохранение полей с версией (concept-save.ts) и дописывание
  // не перетирают друг друга — второй получает конфликт и перечитывает.
  return inSerializableTx(
    deps.prisma,
    async (tx) => {
      const existing = await tx.clientConceptualization.findUnique({
        where: { therapistId_clientId: key },
      });
      const patch = compute(currentState(existing));
      if (Object.keys(patch).length === 0) {
        return existing ? conceptView(existing, existing.history) : null;
      }
      const enc = encryptConceptFields(patch);
      const { row, history } = await writeConceptWithHistory(
        tx,
        key,
        existing,
        enc,
        nowMs,
      );
      return conceptView(row, history);
    },
    conceptStale,
  );
}
