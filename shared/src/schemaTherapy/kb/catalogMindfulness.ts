// Темы каталога-цели из книги ван Фресвайк (карта docs/guide-sources/ван-Фресвайк.md).
// Отдельный файл: catalogTechniques.ts и catalogPractice.ts под храповиком размера.
import type { CatalogTopic } from './catalog';

export type { CatalogTopic };

/** Строка «written»: запись в справочнике есть, id темы = id записи. */
export const w = (id: string): CatalogTopic => ({ id, status: 'written' });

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
  w('mbst_sessions'),
  w('mbst_suitability'),
  w('mbst_group_difficulties'),
  w('mindfulness_programs'),
];
