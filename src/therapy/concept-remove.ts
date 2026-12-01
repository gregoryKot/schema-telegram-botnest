// «Убрать из концептуализации» из справочника: симметрично дописыванию
// (concept-append.ts) снимает режимы, схемы и запросы из списков полей. Связи
// и тексты не трогаются — как снятие чипа во вкладке «Поля» (toggleId).
import {
  patchConceptLists,
  type ConceptAppendState,
  type ConceptPatchDeps,
} from './concept-append';

export interface ConceptRemoveInput {
  modeIds?: string[];
  schemaIds?: string[];
  concernIds?: string[];
}

const LISTS = ['modeIds', 'schemaIds', 'concernIds'] as const;

/** Чистое снятие: только изменившиеся списки; пустой объект — снимать нечего. */
export function mergeConceptRemove(
  cur: ConceptAppendState,
  remove: ConceptRemoveInput,
): Partial<ConceptAppendState> {
  const patch: Partial<ConceptAppendState> = {};
  for (const field of LISTS) {
    const drop = new Set(remove[field] ?? []);
    const next = cur[field].filter((id) => !drop.has(id));
    if (next.length !== cur[field].length) patch[field] = next;
  }
  return patch;
}

/** Связь с клиентом, чтение и запись со снимком истории — одной транзакцией (правило №4). */
export function removeFromConcept(
  deps: ConceptPatchDeps,
  key: { therapistId: bigint; clientId: bigint },
  remove: ConceptRemoveInput,
  nowMs = Date.now(),
) {
  return patchConceptLists(
    deps,
    key,
    (cur) => mergeConceptRemove(cur, remove),
    nowMs,
  );
}
