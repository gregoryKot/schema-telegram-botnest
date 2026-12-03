import { useState, type CSSProperties } from 'react';
import type { TermGroup } from '../clientOverviewModel';
import { GuideTerm } from '../guide/GuideTerm';
import type { GuideTermRef } from '../guide/guideTermContext';
import { limitTermGroups } from './termGroupsLimit';
import '../../../styles/term-groups.css';

interface Props {
  groups: TermGroup[];
  kind: GuideTermRef['kind'];
  head?: (g: TermGroup) => GuideTermRef | null;
  /** Сколько названий показать до «ещё N»; без него — все. */
  limit?: number;
  /** Подпись пункта, если она не просто имя (режим со словами клиента). */
  label?: (item: { id: string; name: string }) => string;
}

// Выбранное в «Полях» и «Обзоре»: строка на группу — тихая подпись слева, названия справа; черта оттенка группы.
// Имя — тихая ссылка на запись справочника (GuideTerm); домен ведёт на лист своей потребности.
export function TermGroups({ groups, kind, head, limit, label }: Props) {
  const [all, setAll] = useState(false);
  const shown = limitTermGroups(groups, all ? undefined : limit);
  if (groups.length === 0) return null;
  return (
    <div className="tg-list">
      {shown.groups.map((g) => {
        const ref = head?.(g);
        return (
          <div key={g.id} className="tg-row tone-border" style={{ '--h': g.hue } as CSSProperties}>
            <div className="tg-name">{ref ? <GuideTerm {...ref}>{g.name}</GuideTerm> : g.name}</div>
            <ul className="tg-items">
              {g.items.map((s) => <li key={s.id}><GuideTerm kind={kind} id={s.id}>{label ? label(s) : s.name}</GuideTerm></li>)}
            </ul>
          </div>
        );
      })}
      {shown.hidden > 0 && <button type="button" className="ds-link tg-more" onClick={() => setAll(true)}>ещё {shown.hidden}</button>}
    </div>
  );
}
