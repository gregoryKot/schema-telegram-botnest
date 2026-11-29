// Каталог «Для терапевта»: темы книги «Луз» (дети и подростки), карта — docs/guide-sources/Дети.md.
import type { CatalogTopic } from './catalog';
import { PRACTICE_CATALOG } from './catalogPractice';

export const PRACTICE_CATALOG_CHILDREN: readonly CatalogTopic[] = [
  {
    id: 'parent_work',
    status: 'written',
  },
  {
    id: 'parent_child_collusion',
    status: 'written',
  },
  {
    id: 'school_work',
    title: 'Школа: трудности обучения, травля, отказ от школы',
    status: 'planned',
    source: 'Луз',
    chapters: ['гл. 6'],
  },
  { id: 'child_imagery_precautions', status: 'written' },
  {
    id: 'child_group',
    title: 'Группа для детей и подростков',
    status: 'planned',
    source: 'Луз',
    chapters: ['гл. 18'],
  },
  { id: 'teen_parent_triangle', status: 'written' },
];

/** Весь каталог «Для терапевта»: общий плюс темы книги «Луз». */
export const PRACTICE_CATALOG_ALL: readonly CatalogTopic[] = [
  ...PRACTICE_CATALOG,
  ...PRACTICE_CATALOG_CHILDREN,
];
