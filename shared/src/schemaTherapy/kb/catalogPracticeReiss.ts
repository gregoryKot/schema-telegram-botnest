// Каталог «Для терапевта»: темы книги Райс–Фогель (группа), карта — docs/guide-sources/Райс-Фогель.md.
import { type CatalogTopic, w } from './catalogMindfulness';
import { PRACTICE_CATALOG_ALL } from './catalogPracticeChildren';

export const PRACTICE_CATALOG_REISS: readonly CatalogTopic[] = [
  ...PRACTICE_CATALOG_ALL,
  w('group_aggressor_limits'),
  w('group_witnessed_confrontation'),
  w('therapist_schemas_in_group'),
  w('four_intervention_levels'),
  w('avoidant_dropout_prevention'),
  w('anger_modes_differentiation'),
];
