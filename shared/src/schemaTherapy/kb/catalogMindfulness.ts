// Темы каталога-цели из книги ван Фресвайк (карта docs/guide-sources/ван-Фресвайк.md).
// Отдельный файл: catalogTechniques.ts и catalogPractice.ts под храповиком размера.
import type { CatalogTopic } from './catalog';

export type { CatalogTopic };

/** Строка «written»: запись в справочнике есть, id темы = id записи. */
export const w = (id: string): CatalogTopic => ({ id, status: 'written' });

const vf = (id: string, title: string, chapters: string[]): CatalogTopic => ({
  id,
  title,
  status: 'planned',
  source: 'ван Фресвайк',
  chapters,
});

export const VF_TECHNIQUES: readonly CatalogTopic[] = [
  w('three_minute_breathing_space'),
  w('mindfulness_practices'),
  w('schema_awareness_practice'),
  w('healthy_modes_mindfulness'),
  w('mindful_juggling'),
  w('mindful_talk_with_close_ones'),
];

export const VF_PRACTICE: readonly CatalogTopic[] = [
  w('mbst_protocol'),
  vf('mbst_sessions', 'Протокол осознанности: сессии 1–8 и контрольные', [
    'гл. 4',
    'гл. 6',
    'гл. 9',
  ]),
  w('mbst_suitability'),
  w('mbst_group_difficulties'),
  w('mindfulness_programs'),
];
