import type { ConceptSkin } from '../../../../../shared/src/therapy/conceptGraph/conceptSkin';

// Вид концептуализации на сайте: общие компоненты shared берут классы отсюда через ConceptSkinContext.
export const CONCEPT_SITE_SKIN: ConceptSkin = {
  label: 'ds-label',
  link: 'ds-link',
  card: 'pp-paper tcp-digest',
  digest: { head: 'tcp-dg-head', title: 'tcp-dg-title', list: 'tcp-dg-list', row: 'tcp-dg-row', term: 'tcp-dg-term', value: 'tcp-dg-value' },
};
