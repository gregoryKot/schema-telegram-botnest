// Каталог «Для терапевта»: темы книги «Луз» (дети и подростки), карта — docs/guide-sources/Дети.md.
import type { CatalogTopic } from './catalog';
import { PRACTICE_CATALOG } from './catalogPracticeKahya';

export const PRACTICE_CATALOG_CHILDREN: readonly CatalogTopic[] = [
  {
    id: 'parent_work',
    status: 'written',
  },
  {
    id: 'parent_child_collusion',
    status: 'written',
  },
  { id: 'school_work', status: 'written' },
  { id: 'child_imagery_precautions', status: 'written' },
  { id: 'child_group', status: 'written' },
  { id: 'teen_parent_triangle', status: 'written' },
];

/** Весь каталог «Для терапевта»: общий плюс темы книги «Луз». */
export const PRACTICE_CATALOG_ALL: readonly CatalogTopic[] = [
  ...PRACTICE_CATALOG,
  ...PRACTICE_CATALOG_CHILDREN,
];
