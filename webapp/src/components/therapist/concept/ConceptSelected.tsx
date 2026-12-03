import { groupModesByGroup } from '../clientModeGroups';
import { groupSchemasByDomain, type TermGroup } from '../clientOverviewModel';
import { domainNeedId } from '../../../../../shared/src/schemaTherapy/schemaNeed';
import { modeName } from '../../../../../shared/src/therapy/conceptGraph/conceptDigestModel';
import type { GuideTermRef } from '../guide/guideTermContext';
import { TermGroups } from './TermGroups';

const domainNeed = (g: TermGroup): GuideTermRef => ({ kind: 'need', id: domainNeedId(g.id) ?? '' });
export function SelectedSchemas({ ids, limit }: { ids: string[]; limit?: number }) {
  return <TermGroups groups={groupSchemasByDomain(ids)} kind="schema" head={domainNeed} limit={limit} />;
}
/** `aliases` — слова клиента по id режима: «Судья (Карающий Критик)». */
export function SelectedModes({ ids, limit, aliases }: { ids: string[]; limit?: number; aliases?: Record<string, string> }) {
  const label = aliases && ((m: { id: string; name: string }) => modeName({ name: m.name, alias: aliases[m.id] ?? '' }));
  return <TermGroups groups={groupModesByGroup(ids)} kind="mode" limit={limit} label={label} />;
}
