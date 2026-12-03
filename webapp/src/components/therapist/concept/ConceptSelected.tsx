import type { CSSProperties } from 'react';
import { groupModesByGroup, groupSchemasByDomain, type TermGroup } from '../clientOverviewModel';
import '../../../styles/therapist-concept.css'; // tcp-sch-*: группы схем и режимов берёт и «Обзор»
import { domainNeedId } from '../../../../../shared/src/schemaTherapy/schemaNeed';
import { GuideTerm } from '../guide/GuideTerm';
import type { GuideTermRef } from '../guide/guideTermContext';

// Спокойный вид карточек «Поля» и «Обзора»: только выбранное, без кнопок-переключателей. Группа (домен схем, группа
// режимов) — черта своего оттенка, подпись со счётчиком и имена списком, по одному на строку; цвет — только в черте.
// Имя — тихая ссылка на запись справочника (GuideTerm); домен ведёт на лист своей потребности.
function TermGroups({ groups, kind, head }: { groups: TermGroup[]; kind: GuideTermRef['kind']; head?: (g: TermGroup) => GuideTermRef | null }) {
  if (groups.length === 0) return null;
  return (
    <div className="tcp-sch-doms">
      {groups.map((g) => {
        const ref = head?.(g);
        return (
          <div key={g.id} className="tcp-sch-dom tone-border" style={{ '--h': g.hue } as CSSProperties}>
            <div className="tcp-sch-head">
              <span className="ds-label">{ref ? <GuideTerm {...ref}>{g.name}</GuideTerm> : g.name}</span>
              <span className="tcp-sch-n" aria-label={`в группе: ${g.items.length}`}>{g.items.length}</span>
            </div>
            <ul className="tcp-sch-list">
              {g.items.map((s) => <li key={s.id}><GuideTerm kind={kind} id={s.id}>{s.name}</GuideTerm></li>)}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
const domainNeed = (g: TermGroup): GuideTermRef | null => {
  const id = domainNeedId(g.id);
  return id ? { kind: 'need', id } : null;
};
export function SelectedSchemas({ ids }: { ids: string[] }) {
  return <TermGroups groups={groupSchemasByDomain(ids)} kind="schema" head={domainNeed} />;
}
export function SelectedModes({ ids }: { ids: string[] }) {
  return <TermGroups groups={groupModesByGroup(ids)} kind="mode" />;
}
