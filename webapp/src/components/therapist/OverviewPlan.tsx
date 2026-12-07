import { BlankRow, BlankRows } from './blank/BlankRow';
import { BlankSection } from './blank/BlankSection';
import { OverviewQuietLine } from './OverviewQuietLine';
import { planView, type PlanBlock } from './overviewWorkModel';

/** «План работы» на «Обзоре»: строка пути («Фаза 2 · 14-я неделя из 40») и пункты в работе; тап ведёт во вкладку плана.
 *  Плана нет вовсе — тихая строка «Плана работы нет · Составить»; показать нечего — ничего. */
export function OverviewPlan({ block, path, onOpenPlan }: { block: PlanBlock; path: string | null; onOpenPlan: () => void }) {
  const view = planView(block, path);
  if (view === 'none') return null;
  if (view === 'empty') return <OverviewQuietLine text="Плана работы нет" action="Составить" onAction={onOpenPlan} />;
  return (
    <BlankSection sign="pattern_steps" title="План работы">
      <BlankRows>
        {path && <BlankRow title="Путь" sub={path} onClick={onOpenPlan} />}
        {block.kind === 'active' && block.items.map((i) => <BlankRow key={i.id} title={i.text} onClick={onOpenPlan} />)}
      </BlankRows>
    </BlankSection>
  );
}
