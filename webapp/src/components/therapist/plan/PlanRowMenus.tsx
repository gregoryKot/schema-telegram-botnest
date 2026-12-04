import { PLAN_STATUSES, type PlanStatus } from '../../../../../shared/src/therapy/plan/planItem';
import { PlanPickMenu } from './PlanPickMenu';
import { statusLabel } from './planModel';

/** Статус пункта — точка и слово, без плашки (в работе — точка тона листа, остальные — серые): тап открывает меню из пяти статусов. */
export function StatusMenu({ status, busy, onPick }: { status: PlanStatus; busy: boolean; onPick: (s: PlanStatus) => void }) {
  const label = statusLabel(status);
  return (
    <PlanPickMenu
      className={`pl-status pl-status--${status}`} disabled={busy} label={`Статус: ${label}. Выбрать`}
      current={status} onPick={(s) => s !== status && onPick(s)} options={PLAN_STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))}
    >
      {label}
    </PlanPickMenu>
  );
}
