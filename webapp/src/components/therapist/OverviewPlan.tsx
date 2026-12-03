import { OverviewSheet } from './OverviewSheet';
import type { PlanBlock } from './overviewWorkModel';

/** Лист «План» с подписью «в работе»: до трёх активных пунктов; плана нет вовсе — лист с «Составить →». Остальное — листа нет. */
export function OverviewPlan({ block, onOpenPlan }: { block: PlanBlock; onOpenPlan: () => void }) {
  if (block.kind === 'empty') return <OverviewSheet kind="plan" title="Плана работы нет" aside={<button type="button" className="ds-link ov2-act" onClick={onOpenPlan}>Составить →</button>} />;
  if (block.kind !== 'active') return null;
  return (
    <OverviewSheet kind="plan" title="План" sub="в работе">
      <ul className="ov2-rows">
        {block.items.map((i) => <li key={i.id} className="ov2-row"><span className="ds-list-title">{i.text}</span></li>)}
      </ul>
    </OverviewSheet>
  );
}
