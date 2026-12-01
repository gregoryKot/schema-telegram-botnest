// Каталог-цель вкладки «Запросы и расстройства» (kb/catalog.ts): что должно быть по литературе.
// planned пишет агент пачкой «запрос: <id>» (knowledge-base.md, раздел 7); out_of_scope — только решение владельца.
import type { CatalogTopic } from './catalog';
import { CONCERNS_NEED_SOURCE } from './catalogConcernsNeedSource';

const w = (id: string): CatalogTopic => ({ id, status: 'written' });

export const CONCERN_CATALOG: readonly CatalogTopic[] = [
  w('bpd'),
  w('narcissism'),
  w('depression'),
  w('cluster_c'),
  w('other_personality_disorders'),
  w('adolescents'),
  w('couples'),
  w('anxiety'),
  w('ocd'),
  w('adjustment_disorder'),
  w('ptsd'),
  w('eating_disorders'),
  w('neurodivergence'),
  w('relationship_patterns'),
  w('infant_regulation'),
  w('addictions'),
  w('older_adults'),
  ...CONCERNS_NEED_SOURCE,
  {
    id: 'forensic',
    title: 'Судебная модель: правонарушители',
    status: 'out_of_scope',
    why: 'владелец вычеркнул Кембридж гл. 16 (2026-11-19, docs/guide-sources/Кембридж.md): справочник — для онлайн-практики',
  },
];
