import type { ReactNode } from 'react';
import { ClientWorkSummary } from './ClientWorkSummary';
import type { ClientDetail } from './clientSheetTypes';
import { GuideSection } from './guide/GuideSection';
import { OverviewFormulaFolds } from './OverviewFormulaFolds';
import { OverviewPlan } from './OverviewPlan';
import type { PlanBlock } from './overviewWorkModel';

interface Props {
  detail: ClientDetail;
  goals?: string;
  plan: PlanBlock;
  /** «О клиенте» — последняя свёртка стопки. */
  memo: ReactNode;
  /** «Между сессиями» — первым в колонке: на телефоне идёт сразу после заданий. */
  between: ReactNode;
}

/** Правая колонка «Обзора»: записи клиента и справка — цель терапии целиком, план в работе и стопка свёрток (схемы,
 *  режимы, сделанное, «О клиенте»). Блок без данных не рисуется. */
export function OverviewAside({ detail, goals, plan, memo, between }: Props) {
  const { setClientTab } = detail;
  return (
    <aside className="tb-col">
      {between}
      {goals && (
        <GuideSection title="Цель терапии" action={<button type="button" className="ds-link tcp-more" onClick={() => setClientTab('concept')}>Концептуализация</button>}>
          <p className="ov-goal">{goals}</p>
        </GuideSection>
      )}
      <OverviewPlan block={plan} onOpenPlan={() => setClientTab('plan')} />
      <div className="tcp-folds">
        <OverviewFormulaFolds detail={detail} />
        <ClientWorkSummary detail={detail} />
        {memo}
      </div>
    </aside>
  );
}
