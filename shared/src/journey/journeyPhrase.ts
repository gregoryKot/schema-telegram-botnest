// Разбор «Критик или забота?» в записи «Моего пути»: приметы — подписями, а не id.
import { PHRASE_CRITERIA } from '../phraseCheck/criteria';
import type { DetailField } from './journeyDetailFields';

export const PHRASE_DETAIL_FIELDS: DetailField[] = [
  ['phrase', 'Было'],
  ['markNames', 'Приметы критика'],
  ['rewrite', 'Ответ себе', 'healthy'],
];

export function withMarkNames<T extends { marks: string[] }>(entry: T) {
  const names = PHRASE_CRITERIA.filter((c) => entry.marks.includes(c.id));
  return { ...entry, markNames: names.map((c) => c.short).join(', ') };
}
