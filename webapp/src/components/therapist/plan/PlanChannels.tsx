import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { PlanItem, PlanRubric } from '../../../../../shared/src/therapy/plan/planItem';
import { useTr } from '../../../utils/addressForm';
import { PaperEmpty } from '../../art/PaperEmpty';
import { BlankRows } from '../blank/BlankRow';
import { BlankSection } from '../blank/BlankSection';
import { PlanItemForm } from './PlanItemForm';
import { groupPlan, isEmptyPlan } from './planModel';
import type { RenderPlanRow } from './planRows';
import type { PlanItems } from './usePlanItems';

interface Props {
  items: PlanItem[];
  plan: PlanItems;
  renderRow: RenderPlanRow;
}

/** Раскладка «По каналам»: пункты по рубрикам справочника, «+ Свой пункт», приглашение у пустого плана. */
export function PlanChannels({ items, plan, renderRow }: Props) {
  const tr = useTr();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [rubric, setRubric] = useState<PlanRubric>('custom');
  const addButton = (cls: string) => <button type="button" className={cls} onClick={() => setAdding(true)}>+ Свой пункт</button>;
  return (
    <>
      {groupPlan(items).map((g) => (
        <BlankSection key={g.rubric} sign="scales" title={g.label} meta={g.items.length}>
          <BlankRows>{g.items.map((item, idx) => renderRow(item, { canUp: idx > 0, canDown: idx < g.items.length - 1 }))}</BlankRows>
        </BlankSection>
      ))}

      {adding ? (
        <div className="pl-add">
          <PlanItemForm
            rubric={rubric} onRubric={setRubric} busy={plan.busyId === 'new'}
            onSave={(text) => plan.add(rubric, text)} onClose={() => setAdding(false)}
          />
        </div>
      ) : isEmptyPlan(items) ? (
        <div>
          <PaperEmpty title="В плане пока пусто">
            {tr('Добавь свой пункт или возьми идею из справочника: у неё есть кнопка «В план».', 'Добавьте свой пункт или возьмите идею из справочника: у неё есть кнопка «В план».')}
          </PaperEmpty>
          <div className="tb-actions tb-mt16">
            <button type="button" className="ds-btn" onClick={() => navigate('/cabinet/guide')}>Открыть справочник</button>
            {addButton('ds-btn ds-btn--secondary')}
          </div>
        </div>
      ) : addButton('ds-link tcp-blank-more')}
    </>
  );
}
