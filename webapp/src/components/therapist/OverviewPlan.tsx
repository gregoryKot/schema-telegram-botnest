import { GuideSection } from './guide/GuideSection';
import type { PlanBlock } from './overviewWorkModel';

/** «План · в работе»: до трёх активных пунктов; плана нет вовсе — «Плана работы нет» с «Составить». Остальное — блока нет. */
export function OverviewPlan({ block, onOpenPlan }: { block: PlanBlock; onOpenPlan: () => void }) {
  const act = (label: string) => <button type="button" className="ds-link tcp-more" onClick={onOpenPlan}>{label}</button>;
  if (block.kind === 'empty') return <GuideSection title="План" action={act('Составить')}><p className="ds-empty">Плана работы нет</p></GuideSection>;
  if (block.kind !== 'active') return null;
  return (
    <GuideSection title="План · в работе" action={act('Открыть план')}>
      <ul className="tcp-needs-list ov-plan">{block.items.map((i) => <li key={i.id}><span className="tcp-need"><span className="tcp-need-dot" aria-hidden="true" />{i.text}</span></li>)}</ul>
    </GuideSection>
  );
}
