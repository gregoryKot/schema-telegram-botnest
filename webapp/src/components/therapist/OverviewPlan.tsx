import { BlankRow } from './blank/BlankRow';
import type { PlanBlock } from './overviewWorkModel';

/** Строка «План» в «Картине»: активные пункты — «в работе» и первый из них; плана нет вовсе — «Плана работы нет» и «Составить».
 *  Грузится, не загрузился, нет активных — строки нет. */
export function OverviewPlan({ block, onOpenPlan }: { block: PlanBlock; onOpenPlan: () => void }) {
  if (block.kind === 'empty') return <BlankRow title="План" sub="Плана работы нет" right="Составить" onClick={onOpenPlan} />;
  if (block.kind !== 'active') return null;
  return <BlankRow title="План" sub={block.items.map((i) => i.text).join(' · ')} right="в работе" onClick={onOpenPlan} />;
}
