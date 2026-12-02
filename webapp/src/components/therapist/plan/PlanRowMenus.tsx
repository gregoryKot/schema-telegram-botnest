import { PLAN_STATUSES, type PlanStatus } from '../../../../../shared/src/therapy/plan/planItem';
import { hueStyle } from '../../../lib/tone'; import { PlanPickMenu } from './PlanPickMenu';
import { statusLabel } from './planModel'; import { statusHue } from './planStatusTone';

/** Ярлык статуса на бумаге (pp-tag, тон по статусу; «намечено» — нейтральный, цвет у отличающихся): тап открывает меню из пяти статусов. */
export function StatusMenu({ status, busy, onPick }: { status: PlanStatus; busy: boolean; onPick: (s: PlanStatus) => void }) {
  const label = statusLabel(status);
  return (
    <PlanPickMenu
      className={`pp-tag pl-status pl-status--${status}`} style={status === 'planned' ? undefined : hueStyle(statusHue(status))} disabled={busy} label={`Статус: ${label}. Выбрать`}
      current={status} onPick={(s) => s !== status && onPick(s)} options={PLAN_STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))}
    >
      {label}
    </PlanPickMenu>
  );
}
