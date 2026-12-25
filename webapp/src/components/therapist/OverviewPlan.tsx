import { BlankRow, BlankRows } from './blank/BlankRow';
import { BlankSection } from './blank/BlankSection';
import { OverviewQuietLine } from './OverviewQuietLine';
import type { PlanBlock } from './overviewWorkModel';

/** «Сегодня на сессии» / «На следующую сессию» (sessionPlanTitle): пункты плана в работе. Их нет — раздела нет. */
export function OverviewPlan({ title, block, onOpenPlan }: { title: string; block: PlanBlock; onOpenPlan: () => void }) {
  if (block.kind !== 'active') return null;
  return (
    <BlankSection sign="pattern_steps" title={title} meta="в работе по плану">
      <BlankRows>{block.items.map((i) => <BlankRow key={i.id} title={i.text} onClick={onOpenPlan} />)}</BlankRows>
    </BlankSection>
  );
}

/** Где мы на пути: название идущей фазы (overviewPath). Нет ни пути, ни плана — тихая строка «Плана работы нет · Составить». */
export function OverviewPath({ path, block, onOpenPlan }: { path: { title: string; sub?: string } | null; block: PlanBlock; onOpenPlan: () => void }) {
  if (!path) return block.kind === 'empty' ? <OverviewQuietLine text="Плана работы нет" action="Составить" onAction={onOpenPlan} /> : null;
  return (
    <BlankSection sign="roots" title="Путь терапии">
      <BlankRows><BlankRow title={path.title} sub={path.sub} onClick={onOpenPlan} /></BlankRows>
    </BlankSection>
  );
}
