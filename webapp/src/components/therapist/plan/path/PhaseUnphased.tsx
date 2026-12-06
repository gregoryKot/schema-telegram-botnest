import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { BlankRows } from '../../blank/BlankRow';
import { BlankSection } from '../../blank/BlankSection';
import type { PhaseOption } from '../planModel';
import type { RenderPlanRow } from '../planRows';
import { usePhaseDrop } from './phaseDrop';
import { usePlanDragActive } from './planDragActive';

type Props = { items: PlanItem[]; phases: PhaseOption[]; renderRow: RenderPlanRow; onDropItem: (itemId: number) => void };

/** «Без фазы»: пункты вне фаз; пока их нет — только на время перетаскивания, пунктирной строкой-приёмником. */
export function PhaseUnphased({ items, phases, renderRow, onDropItem }: Props) {
  const drop = usePhaseDrop(onDropItem);
  const dragging = usePlanDragActive();
  if (items.length === 0 && !dragging) return null;
  return (
    <div className={`ph-unphased${drop.over ? ' is-drop' : ''}`} {...drop.props}>
      <BlankSection sign="sheets" title="Без фазы" meta={items.length || undefined}>
        {items.length > 0 ? <BlankRows>{items.map((item) => renderRow(item, undefined, phases))}</BlankRows>
          : <div className="ph-unphased-slot">Отпустить здесь — пункт выйдет из фазы</div>}
      </BlankSection>
    </div>
  );
}
