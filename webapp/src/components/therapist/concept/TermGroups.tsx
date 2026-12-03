import type { CSSProperties } from 'react';
import type { TermGroup } from '../clientOverviewModel';
import { GuideTerm } from '../guide/GuideTerm';
import type { GuideTermRef } from '../guide/guideTermContext';
import '../../../styles/term-groups.css';

interface Props {
  groups: TermGroup[];
  kind: GuideTermRef['kind'];
  head?: (g: TermGroup) => GuideTermRef | null;
}

// Выбранное в «Полях»: строка на группу — тихая подпись слева, названия справа; черта оттенка группы.
// Имя — тихая ссылка на запись справочника (GuideTerm); домен ведёт на лист своей потребности.
export function TermGroups({ groups, kind, head }: Props) {
  if (groups.length === 0) return null;
  return (
    <div className="tg-list">
      {groups.map((g) => {
        const ref = head?.(g);
        return (
          <div key={g.id} className="tg-row tone-border" style={{ '--h': g.hue } as CSSProperties}>
            <div className="tg-name">{ref ? <GuideTerm {...ref}>{g.name}</GuideTerm> : g.name}</div>
            <ul className="tg-items">
              {g.items.map((s) => <li key={s.id}><GuideTerm kind={kind} id={s.id}>{s.name}</GuideTerm></li>)}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
