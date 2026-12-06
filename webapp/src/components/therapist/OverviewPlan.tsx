import { BlankRow } from './blank/BlankRow';
import type { PlanBlock } from './overviewWorkModel';

/** Строки «Путь» и «План» в «Картине». Путь — «Фаза 2 · 14-я неделя из 40», если путь есть и стартовал.
 *  План: активные пункты — «в работе»; плана нет вовсе — «Плана работы нет» и «Составить»; иначе строки нет. */
export function OverviewPlan({ block, path, onOpenPlan }: { block: PlanBlock; path: string | null; onOpenPlan: () => void }) {
  return (
    <>
      {path && <BlankRow title="Путь" sub={path} onClick={onOpenPlan} />}
      {block.kind === 'empty' && <BlankRow title="План" sub="Плана работы нет" right="Составить" onClick={onOpenPlan} />}
      {block.kind === 'active' && <BlankRow title="План" sub={block.items.map((i) => i.text).join(' · ')} right="в работе" onClick={onOpenPlan} />}
    </>
  );
}
