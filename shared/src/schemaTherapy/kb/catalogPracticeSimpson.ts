// Каталог «Для терапевта»: темы книги Симпсон (РПП), карта — docs/guide-sources/Симпсон.md.
import { type CatalogTopic, w } from './catalogMindfulness';
import { PRACTICE_CATALOG_REISS } from './catalogPracticeReiss';

export const PRACTICE_CATALOG_SIMPSON: readonly CatalogTopic[] = [
  ...PRACTICE_CATALOG_REISS,
  w('eating_assessment'),
  w('critic_or_overcontroller'),
  w('connection_limits_balance'),
  w('cst_bulimia'),
  w('eating_group'),
  w('healthy_adult_messages'),
  w('eating_hindering_modes'),
  w('eating_group_stuck'),
  w('therapist_chemistry_eating'),
];
