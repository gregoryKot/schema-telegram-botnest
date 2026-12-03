import { useState } from 'react';
import { domainNeedId } from '../../../../../shared/src/schemaTherapy/schemaNeed';
import { domainLook, modeGroupLook, type SheetLook } from '../../../../../shared/src/theme/entityLook';
import { modeName } from '../../../../../shared/src/therapy/conceptGraph/conceptDigestModel';
import { hueStyle } from '../../../lib/tone';
import { SignArt } from '../../art/SignArt';
import { groupModesByGroup } from '../clientModeGroups';
import { groupSchemasByDomain, type TermGroup } from '../clientOverviewModel';
import { GuideTerm } from '../guide/GuideTerm';
import type { GuideTermRef } from '../guide/guideTermContext';
import { limitTermGroups } from './termGroupsLimit';

interface Props {
  groups: TermGroup[];
  kind: GuideTermRef['kind'];
  look: (g: TermGroup) => SheetLook | null;
  head?: (g: TermGroup) => GuideTermRef;
  /** Сколько названий показать до «ещё N». */
  limit: number;
  /** Подпись пункта, если она не просто имя (режим со словами клиента). */
  label?: (item: { id: string; name: string }) => string;
}

// Формула «Обзора» листами «Справочника»: лист оттенка домена или группы со знаком, названия — крупно,
// группа — тихой подписью под ними. Имя — тихая ссылка на запись справочника (GuideTerm).
function FormulaSheets({ groups, kind, look, head, limit, label }: Props) {
  const [all, setAll] = useState(false);
  const shown = limitTermGroups(groups, all ? undefined : limit);
  return (
    <div className="ov2-terms">
      {shown.groups.map((g) => {
        const l = look(g);
        return (
          <div key={g.id} className="pp-paper ov2-term" style={hueStyle(l?.hue ?? g.hue)}>
            {l?.sign && <span className="ov2-sheet-art" aria-hidden="true"><SignArt sign={l.sign} size="row" /></span>}
            <div className="ov2-term-body">
              <ul className="ov2-term-names">
                {g.items.map((s) => <li key={s.id}><GuideTerm kind={kind} id={s.id}>{label ? label(s) : s.name}</GuideTerm></li>)}
              </ul>
              <div className="ds-list-sub ov2-term-group">{head ? <GuideTerm {...head(g)}>{g.name}</GuideTerm> : g.name}</div>
            </div>
          </div>
        );
      })}
      {shown.hidden > 0 && <button type="button" className="ds-link ov2-act ov2-terms-more" onClick={() => setAll(true)}>ещё {shown.hidden}</button>}
    </div>
  );
}

/** Схемы клиента по доменам; домен ведёт на лист своей потребности. */
export function SchemaSheets({ ids, limit }: { ids: string[]; limit: number }) {
  return (
    <FormulaSheets groups={groupSchemasByDomain(ids)} kind="schema" limit={limit} look={(g) => domainLook(g.id)}
      head={(g) => ({ kind: 'need', id: domainNeedId(g.id) ?? '' })} />
  );
}

/** Режимы клиента по группам; `aliases` — слова клиента по id режима: «Судья (Карающий Критик)». */
export function ModeSheets({ ids, limit, aliases }: { ids: string[]; limit: number; aliases: Record<string, string> }) {
  return (
    <FormulaSheets groups={groupModesByGroup(ids)} kind="mode" limit={limit} look={(g) => modeGroupLook(g.id)}
      label={(m) => modeName({ name: m.name, alias: aliases[m.id] ?? '' })} />
  );
}
