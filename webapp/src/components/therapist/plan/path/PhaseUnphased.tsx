import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { BlankRows } from '../../blank/BlankRow';
import { BlankSection } from '../../blank/BlankSection';
import type { PhaseOption } from '../planModel';
import type { RenderPlanRow } from '../planRows';
import { usePhaseDrop } from './phaseDrop';

interface Props {
  items: PlanItem[];
  phases: PhaseOption[];
  renderRow: RenderPlanRow;
  onDropItem: (itemId: number) => void;
}

/** «Без фазы»: пункты, которых нет ни в одной фазе; пока таких нет, раздела нет. Сюда тоже можно бросить строку. */
export function PhaseUnphased({ items, phases, renderRow, onDropItem }: Props) {
  const drop = usePhaseDrop(onDropItem);
  if (items.length === 0) return null;
  return (
    <div className={`ph-unphased${drop.over ? ' is-drop' : ''}`} {...drop.props}>
      <BlankSection sign="sheets" title="Без фазы" meta={items.length}>
        <BlankRows>{items.map((item) => renderRow(item, undefined, phases))}</BlankRows>
      </BlankSection>
    </div>
  );
}
