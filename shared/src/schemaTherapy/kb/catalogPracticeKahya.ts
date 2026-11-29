// Каталог «Для терапевта»: темы книги «Кахья» (нейроотличные клиенты), карта — docs/guide-sources/Kahya.md.
import type { CatalogTopic } from './catalog';
import { PRACTICE_CATALOG as BASE } from './catalogPractice';

export const PRACTICE_CATALOG: readonly CatalogTopic[] = [
  ...BASE,
  { id: 'affirming_limit_setting', status: 'written' },
  { id: 'demand_avoidance_stance', status: 'written' },
];
