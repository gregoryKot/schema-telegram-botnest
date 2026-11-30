import type { ReactNode } from 'react';
import type { SheetLook } from '../../../../shared/src/theme/entityLook';
import { SignGroup } from '../schemaSheets/SignGroup';

interface PaperGroupData {
  id: string;
  name: string;
  /** Бумага и знак группы: домен — domainLook, группа режимов — modeGroupLook. */
  look: SheetLook;
  items: { id: string; name: string }[];
}

interface Props {
  label: string;
  /** Правый слот шапки: счётчик («4 в работе») … */
  sub?: string;
  /** … или ссылка-действие («Редактировать →»). */
  action?: ReactNode;
  groups: PaperGroupData[];
}

// Секция «Обзора» с группами — домены схем, группы режимов: SignGroup на бумаге своего оттенка, знак — малый в
// углу листа, строки через тонкую линию прямо на бумаге, без белого списка (макет 3, правило .tk-rows в
// therapist-card.css). Колонки — по ширине колонки «Обзора» (контейнер .tk-groups-box), а не окна.
export function PaperGroups({ label, sub, action, groups }: Props) {
  return (
    <section className="pp-block tk-leaf tk-sec">
      <div className="ds-head-row tk-card-head">
        <h2 className="ds-label tk-sec-label">{label}</h2>
        {sub && <span className="ds-sub">{sub}</span>}
        {action}
      </div>
      <div className="tk-groups-box">
        <div className="tk-groups">
          {groups.map(g => (
            <SignGroup key={g.id} look={g.look} title={g.name} rowsClassName="tk-rows">
              {g.items.map(i => <div key={i.id} className="tk-item">{i.name}</div>)}
            </SignGroup>
          ))}
        </div>
      </div>
    </section>
  );
}
