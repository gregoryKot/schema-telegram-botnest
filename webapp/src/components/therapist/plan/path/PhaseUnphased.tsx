import { useState } from 'react';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import type { PhaseOption } from '../planModel';
import type { RenderPlanRow } from '../planRows';
import { PhaseAddItem } from './PhaseAddItem';
import { PhaseFoldHead } from './PhaseFoldHead';
import { usePhaseDrop } from './phaseDrop';
import { phaseItemsLabel } from './phaseItemsLabel';

interface Props {
  items: PlanItem[];
  phases: PhaseOption[];
  renderRow: RenderPlanRow;
  addBusy: boolean;
  onAdd: (text: string) => Promise<boolean>;
  onDropItem: (itemId: number) => void;
}

/** «Без фазы» — свёрнутая строка, как фазы ленты: число пунктов или «пусто»; на неё можно бросить пункт и свёрнутой. */
export function PhaseUnphased({ items, phases, renderRow, addBusy, onAdd, onDropItem }: Props) {
  const [open, setOpen] = useState(false);
  const drop = usePhaseDrop(onDropItem);
  return (
    <section className={`tcp-fold ph-fold ph-card ph-unphased${open ? ' is-open' : ''}${drop.over ? ' is-drop' : ''}`} {...drop.props}>
      <PhaseFoldHead name="Без фазы" sub={items.length > 0 ? phaseItemsLabel(items.length) : 'пусто'} open={open} onToggle={() => setOpen(!open)} what="«Без фазы»" />
      <div className="ph-body">
        {items.length > 0 && <div className="pl-list">{items.map((item) => renderRow(item, undefined, phases))}</div>}
        <PhaseAddItem busy={addBusy} onAdd={onAdd} />
      </div>
    </section>
  );
}
