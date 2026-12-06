import { citedSources, type GuideSource } from './sources';

// 18 режимов MODE_GROUPS вне базового списка Янга 2003 и SMI Лобестаэль 2007 (Уязвимый, Сердитый, Разъярённый,
// Импульсивный, Недисциплинированный, Счастливый Ребёнок, Послушный Капитулянт, оба Отстранённых, Самовозвеличиватель,
// Агрессор, оба Критика Янга, Здоровый Взрослый, четыре уязвимых подтипа Янга). Карта — docs/guide-sources/Неофициальные-режимы.md.
export const EXTENDED_MODE_IDS: readonly string[] = [
  'stubborn_child',
  'helpless_surrenderer',
  'avoidant_protector',
  'angry_protector',
  'overcontroller',
  'perfectionistic_oc',
  'suspicious_oc',
  'invincible_oc',
  'flagellating_oc',
  'compulsive_oc',
  'worrying_oc',
  'scolding_oc',
  'manipulative',
  'predator',
  'attention_seeker',
  'pollyanna',
  'guilt_critic',
  'good_parent',
];

/** «Фамилия, год» первой книги полки с автором и годом в `sources` записи; нет такой — undefined (не выдумываем). */
export function sourceAuthorYear(sources: string): string | undefined {
  const book = citedSources(sources).find((s) => s.author && yearOf(s));
  if (!book?.author) return undefined;
  const names = book.author
    .replace(/\(.*?\)/g, '')
    .split(/,| и | & /)
    .map((n) => n.trim())
    .filter(Boolean);
  const surname = names[0].split(/\s+/).pop();
  return `${surname}${names.length > 1 ? ' и др.' : ''}, ${yearOf(book)}`;
}

const yearOf = (s: GuideSource) => s.title?.match(/\b(19|20)\d{2}\b/g)?.pop();

/** Подпись над названием листа режима из расширенного списка; базовый режим и режим без источника — undefined. */
export function extendedModeLabel(
  modeId: string,
  sources: string,
): string | undefined {
  if (!EXTENDED_MODE_IDS.includes(modeId)) return undefined;
  const cite = sourceAuthorYear(sources);
  return cite && `Расширенный список · ${cite}`;
}
