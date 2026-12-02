import type { PracticeGroupId, PracticeNote } from '../../../../../shared/src/schemaTherapy/guide';

/** Группы заметок «Для терапевта», которые советует план; «Терапевт и формат» (свои схемы терапевта) — не про клиента. */
const ADVICE_GROUPS: ReadonlySet<PracticeGroupId> = new Set(['start', 'stuck', 'hard', 'method']);

export const PLAN_ADVICE_NOTES_LIMIT = 5;

/** Заметки группы start/stuck/hard/method, чьи режимы или схемы есть у клиента: больше совпадений — выше, при равных — порядок справочника. */
export function planAdviceNotes(
  notes: readonly PracticeNote[], ctx: { modeIds: readonly string[]; schemaIds: readonly string[] }, limit = PLAN_ADVICE_NOTES_LIMIT,
): PracticeNote[] {
  const hits = (ids: readonly string[] | undefined, own: readonly string[]) => (ids ?? []).filter((id) => own.includes(id)).length;
  return notes
    .filter((n) => ADVICE_GROUPS.has(n.group))
    .map((note, index) => ({ note, index, score: hits(note.modeIds, ctx.modeIds) + hits(note.schemaIds, ctx.schemaIds) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((r) => r.note);
}
