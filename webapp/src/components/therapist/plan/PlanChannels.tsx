import { useState } from 'react';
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
  /** «Собрать путь»; null — путь уже есть или ещё не пришёл. */
  onBuildPath: (() => void) | null;
}

/** Раскладка «По каналам»: пункты по рубрикам справочника и «+ Свой пункт»; пути нет — «Собрать путь», у пустого плана главной кнопкой. */
export function PlanChannels({ items, plan, renderRow, onBuildPath }: Props) {
  const tr = useTr();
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
            {onBuildPath && tr('Собери путь: терапия разложится по фазам, и будет видно, что делать сейчас. Или начни с одного пункта.', 'Соберите путь: терапия разложится по фазам, и будет видно, что делать сейчас. Или начните с одного пункта.')}
          </PaperEmpty>
          <div className="tb-actions tb-mt16">
            {onBuildPath && <button type="button" className="ds-btn" onClick={onBuildPath}>Собрать путь</button>}
            {addButton('ds-btn ds-btn--secondary')}
          </div>
        </div>
      ) : (
        <div className="tb-actions">
          {addButton('ds-link tcp-blank-more')}
          {onBuildPath && <button type="button" className="ds-btn ds-btn--sm ds-btn--secondary" onClick={onBuildPath}>Собрать путь</button>}
        </div>
      )}
    </>
  );
}
