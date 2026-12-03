import type { PracticeNote } from '../types';

// Заметки «Для терапевта» без единой связи — по сути общие: о самом терапевте или формате работы,
// не о режиме, схеме, технике или запросе. Новая строка — только с причиной.
export const PRACTICE_NOTE_NO_LINKS: Record<string, string> = {
  self_practice_formats:
    'формат самопрактики терапевта (один, пара, группа), не о работе с клиентом',
  therapist_focus_problem:
    'выбор своей проблемы для самопрактики; диагнозы клиентов названы как поводы, не как предмет',
};

/** id заметок без единой связи (режим, схема, техника, запрос), кроме общих по сути из списка исключений. */
export function unlinkedNotes(
  notes: readonly PracticeNote[],
  exempt: Readonly<Record<string, string>>,
): string[] {
  const has = (a?: readonly string[]) => (a?.length ?? 0) > 0;
  return notes
    .filter(
      (n) =>
        !has(n.modeIds) &&
        !has(n.schemaIds) &&
        !has(n.techniques) &&
        !has(n.concernIds),
    )
    .map((n) => n.id)
    .filter((id) => !(id in exempt));
}
