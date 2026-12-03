import { groupModesByGroup } from '../clientModeGroups';
import { groupSchemasByDomain, type TermGroup } from '../clientOverviewModel';
import { domainNeedId } from '../../../../../shared/src/schemaTherapy/schemaNeed';
import type { GuideTermRef } from '../guide/guideTermContext';
import { TermGroups } from './TermGroups';

const domainNeed = (g: TermGroup): GuideTermRef => ({ kind: 'need', id: domainNeedId(g.id) ?? '' });
export function SelectedSchemas({ ids }: { ids: string[] }) {
  return <TermGroups groups={groupSchemasByDomain(ids)} kind="schema" head={domainNeed} />;
}
export function SelectedModes({ ids }: { ids: string[] }) {
  return <TermGroups groups={groupModesByGroup(ids)} kind="mode" />;
}
