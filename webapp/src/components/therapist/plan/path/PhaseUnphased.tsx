import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { BlankRows } from '../../blank/BlankRow';
import { BlankSection } from '../../blank/BlankSection';
import type { PhaseOption } from '../planModel';
import type { RenderPlanRow } from '../planRows';
import { usePhaseDrop } from './phaseDrop';
import { usePlanDragActive } from './planDragActive';

type Props = { items: PlanItem[]; phases: PhaseOption[]; renderRow: RenderPlanRow; onDropItem: (itemId: number) => void; title?: string };

/** «Без фазы» (пути нет — «Пункты плана»): пункты вне фаз; пока их нет — только на время перетаскивания, пунктирной строкой-приёмником. */
export function PhaseUnphased({ items, phases, renderRow, onDropItem, title = 'Без фазы' }: Props) {
  const drop = usePhaseDrop(onDropItem);
  const dragging = usePlanDragActive();
  if (items.length === 0 && !dragging) return null;
  return (
    <div className={`ph-unphased${drop.over ? ' is-drop' : ''}`} {...drop.props}>
      <BlankSection sign="sheets" title={title} meta={items.length || undefined}>
        {items.length > 0 ? <BlankRows>{items.map((item) => renderRow(item, undefined, phases.length > 0 ? phases : undefined))}</BlankRows>
          : <div className="ph-unphased-slot">Отпустить здесь — пункт выйдет из фазы</div>}
      </BlankSection>
    </div>
  );
}
