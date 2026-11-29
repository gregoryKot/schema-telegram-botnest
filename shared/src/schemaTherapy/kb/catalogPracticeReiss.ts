// Каталог «Для терапевта»: темы книги «Райс» (эмпатическая конфронтация), карта — docs/guide-sources/Райс-Фогель.md.
import type { CatalogTopic } from './catalog';
import { PRACTICE_CATALOG_ALL as BASE } from './catalogPracticeChildren';

export const PRACTICE_CATALOG_ALL: readonly CatalogTopic[] = [
  ...BASE,
  { id: 'four_intervention_levels', status: 'written' },
];
