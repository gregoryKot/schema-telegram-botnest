import { OverviewLine } from './OverviewLine';
import type { PlanBlock } from './overviewWorkModel';

/** «План · в работе»: до трёх активных пунктов; плана нет вовсе — строка «Составить →». Остальное — блока нет. */
export function OverviewPlan({ block, onOpenPlan }: { block: PlanBlock; onOpenPlan: () => void }) {
  if (block.kind === 'empty') return <section className="tk-sec"><OverviewLine text="Плана работы нет" action="Составить →" onAction={onOpenPlan} /></section>;
  if (block.kind !== 'active') return null;
  return (
    <section className="tk-sec">
      <h2 className="ds-label tk-sec-label">План · в работе</h2>
      <ul className="ov2-rows">
        {block.items.map((i) => <li key={i.id} className="ov2-row"><span className="ds-list-title">{i.text}</span></li>)}
      </ul>
    </section>
  );
}
