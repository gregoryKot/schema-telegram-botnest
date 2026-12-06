import type { CSSProperties, ReactNode } from 'react';
import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { ClientWorkSummary } from './ClientWorkSummary';
import type { ClientDetail } from './clientSheetTypes';
import { BlankRow, BlankRows } from './blank/BlankRow';
import { BlankSection } from './blank/BlankSection';
import { OverviewPlan } from './OverviewPlan';
import { pictureHasRows, type PlanBlock } from './overviewWorkModel';

interface Props {
  detail: ClientDetail;
  goals?: string;
  plan: PlanBlock;
  /** «Фаза 2 · 14-я неделя из 40» (overviewPathText); пути нет — null. */
  path: string | null;
  /** «О клиенте» — последняя свёртка стопки. */
  memo: ReactNode;
}

/** Правая колонка «Обзора»: цель терапии листом, «Картина» (число схем и режимов, план) и свёртки «Что было сделано» и «О клиенте».
 *  Блок без данных не рисуется. */
export function OverviewAside({ detail, goals, plan, path, memo }: Props) {
  const { setClientTab, activeSchemaIds, activeModeIds } = detail;
  const toConcept = () => setClientTab('concept');
  const num = (n: number) => <span className="tcp-row-num">{n}</span>;
  return (
    <aside className="tcp-blank-col">
      {goals && (
        <BlankSection sign="horizon" title="Цель терапии">
          <div className="pp-paper tcp-sheet-text" style={{ '--h': PAPER_HUE.moss } as CSSProperties}><p className="tcp-sheet-big ov-goal">{goals}</p></div>
        </BlankSection>
      )}
      {pictureHasRows(activeSchemaIds.length, activeModeIds.length, plan, path) && (
        <BlankSection sign="cluster" title="Картина">
          <BlankRows>
            {activeSchemaIds.length > 0 && <BlankRow title="Схемы" right={num(activeSchemaIds.length)} onClick={toConcept} />}
            {activeModeIds.length > 0 && <BlankRow title="Режимы" right={num(activeModeIds.length)} onClick={toConcept} />}
            <OverviewPlan block={plan} path={path} onOpenPlan={() => setClientTab('plan')} />
          </BlankRows>
        </BlankSection>
      )}
      <div className="tcp-folds">
        <ClientWorkSummary detail={detail} />
        {memo}
      </div>
    </aside>
  );
}
