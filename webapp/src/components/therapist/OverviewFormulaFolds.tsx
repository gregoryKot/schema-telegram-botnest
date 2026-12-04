import { domainNeedId } from '../../../../shared/src/schemaTherapy/schemaNeed';
import { domainLook, modeGroupLook, type SignKey } from '../../../../shared/src/theme/entityLook';
import { modeName } from '../../../../shared/src/therapy/conceptGraph/conceptDigestModel';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { SignArt } from '../art/SignArt';
import { groupModesByGroup } from './clientModeGroups';
import { groupSchemasByDomain, type TermGroup } from './clientOverviewModel';
import type { ClientDetail } from './clientSheetTypes';
import { TermGroups } from './concept/TermGroups';
import { TabFold } from './TabFold';
import { clientConceptLinks } from './useClientConceptGraph';

const count = (groups: TermGroup[]) => groups.reduce((n, g) => n + g.items.length, 0);
/** Знаки групп в шапке свёртки (серые — от .tcp-fold-signs); группа без знака пропускается. */
const signs = (groups: TermGroup[], look: (id: string) => { sign?: SignKey } | null) =>
  groups.map((g) => { const sign = look(g.id)?.sign; return sign ? <SignArt key={g.id} sign={sign} size="row" /> : null; });

/** Схемы и режимы клиента свёртками «Обзора»: в шапке число, знаки и «4 домена» / «5 групп»; в теле — группы с
 *  названиями (домен ведёт на лист потребности, режим — со словами клиента). Свёртка без пунктов не рисуется. */
export function OverviewFormulaFolds({ detail }: { detail: ClientDetail }) {
  const schemas = groupSchemasByDomain(detail.activeSchemaIds);
  const aliases = new Map<string, string>();
  if (detail.activeModeIds.length > 0) {
    for (const l of clientConceptLinks(detail).source.modeLinks) if (l.alias.trim()) aliases.set(l.modeId, l.alias.trim());
  }
  const modes = groupModesByGroup(detail.activeModeIds).map((g) => ({
    ...g, items: g.items.map((m) => ({ id: m.id, name: modeName({ name: m.name, alias: aliases.get(m.id) ?? '' }) })),
  }));
  return (
    <>
      {schemas.length > 0 && (
        <TabFold title="Схемы" count={count(schemas)} signs={signs(schemas, domainLook)}
          sub={`${schemas.length} ${pluralRu(schemas.length, 'домен', 'домена', 'доменов')}`}>
          <TermGroups groups={schemas} kind="schema" head={(g) => { const id = domainNeedId(g.id); return id ? { kind: 'need', id } : null; }} />
        </TabFold>
      )}
      {modes.length > 0 && (
        <TabFold title="Режимы" count={count(modes)} signs={signs(modes, modeGroupLook)}
          sub={`${modes.length} ${pluralRu(modes.length, 'группа', 'группы', 'групп')}`}>
          <TermGroups groups={modes} kind="mode" />
        </TabFold>
      )}
    </>
  );
}
