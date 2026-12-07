import type { CSSProperties, ReactNode } from 'react';
import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { ClientWorkSummary } from './ClientWorkSummary';
import type { ClientDetail } from './clientSheetTypes';
import { BlankSection } from './blank/BlankSection';
import { OverviewPlan } from './OverviewPlan';
import type { PlanBlock } from './overviewWorkModel';

interface Props {
  detail: ClientDetail;
  goals?: string;
  plan: PlanBlock;
  /** «Фаза 2 · 14-я неделя из 40» (overviewPathText); пути нет — null. */
  path: string | null;
  /** «О клиенте» — последняя свёртка стопки. */
  memo: ReactNode;
}

/** Правая колонка «Обзора»: цель терапии листом, «План работы» (путь и пункты в работе) и свёртки «Что было сделано»
 *  и «О клиенте». Блок без данных не рисуется; числа схем и режимов здесь нет — они во вкладках. */
export function OverviewAside({ detail, goals, plan, path, memo }: Props) {
  return (
    <aside className="tcp-blank-col">
      {goals && (
        <BlankSection sign="horizon" title="Цель терапии">
          <div className="pp-paper tcp-sheet-text" style={{ '--h': PAPER_HUE.moss } as CSSProperties}><p className="ov-goal">{goals}</p></div>
        </BlankSection>
      )}
      <OverviewPlan block={plan} path={path} onOpenPlan={() => detail.setClientTab('plan')} />
      <div className="tcp-folds">
        <ClientWorkSummary detail={detail} />
        {memo}
      </div>
    </aside>
  );
}
