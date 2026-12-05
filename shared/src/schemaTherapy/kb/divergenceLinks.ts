// Обратная сторона `divergenceIds` (.claude/rules/knowledge-base.md, раздел 2): расхождение → записи.
import type { Tr } from '../guide/types';
import {
  buildConcernGuides,
  buildModeGuides,
  buildTechniqueGuides,
  practiceNotes,
} from '../guide/index';

const tr: Tr = (t) => t;

export type DivergenceRecordKind = 'mode' | 'technique' | 'note' | 'concern';

/** Записи режимов, техник, «Для терапевта» и запросов, которые ссылаются на расхождение авторов. */
export function recordsOfDivergence(
  id: string,
): { kind: DivergenceRecordKind; id: string }[] {
  const pick = <T extends { divergenceIds?: string[] }>(
    kind: DivergenceRecordKind,
    all: T[],
    idOf: (r: T) => string,
  ) =>
    all
      .filter((r) => r.divergenceIds?.includes(id))
      .map((r) => ({ kind, id: idOf(r) }));
  return [
    ...pick('mode', buildModeGuides(tr), (g) => g.modeId),
    ...pick('technique', buildTechniqueGuides(tr), (g) => g.id),
    ...pick('note', practiceNotes(tr), (g) => g.id),
    ...pick('concern', buildConcernGuides(tr), (g) => g.id),
  ];
}
