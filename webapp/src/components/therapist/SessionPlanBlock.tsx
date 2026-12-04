import '../../styles/therapist-path.css';
import type { UserId } from '../../api';
import type { PlanItem, PlanStatus } from '../../../../shared/src/therapy/plan/planItem';
import { Skeleton } from '../Skeleton';
import { PLAN_STATUS_LABEL } from './plan/planModel';
import { RowMenu, RowMenuItem } from '../RowMenu';
import { useSessionPlan } from './useSessionPlan';
const QUICK = [['done', 'Сделано'], ['postponed', 'Отложить']] as const;

interface Props {
  clientId: UserId;
  selected: number[];
  onChange: (ids: number[]) => void;
  /** Меняется после сохранения записи: статусы пунктов перечитываются. */
  reloadKey?: number;
}

/** «Из плана» в форме итогов (#1522): чипы-отметки «работали» по пунктам плана; «Сделано» / «Отложить» — в меню «···». Нет кандидатов — ничего. */
export function SessionPlanBlock({ clientId, selected, onChange, reloadKey }: Props) {
  const plan = useSessionPlan(clientId, reloadKey);
  if (plan.loading) {
    return (
      <div className="tsd-chips" aria-hidden>
        {[150, 120, 170].map((w) => <Skeleton key={w} width={w} height={36} />)}
      </div>
    );
  }
  if (plan.groups.length === 0) return null;
  const flip = (id: number) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const shown = (item: PlanItem): PlanStatus => plan.statuses[item.id] ?? (selected.includes(item.id) && item.status === 'planned' ? 'active' : item.status);
  // Пункт — чип-отметка «работали» (подпись «Над чем работали» — у формы); статус, кроме «в работе», — тихим словом в чипе.
  return (
    <>
      {plan.groups.map((g) => (
        <div key={g.phaseId ?? 'none'} className="tsd-plan-group" role="group" aria-label={g.name ?? 'Без фазы'}>
          {plan.hasPath && <div className="tb-meta">{g.name ?? 'Без фазы'}{g.current && ' · сейчас'}</div>}
          <div className="tsd-chips">
            {g.items.map((item) => {
              const status = shown(item);
              const on = selected.includes(item.id);
              return (
                <span key={item.id} className="tsd-chip-item">
                  <label className={`ds-chip ds-chip--toggle tsd-chip${on ? ' is-on' : ''}`}>
                    <input type="checkbox" className="tsd-vh" checked={on} onChange={() => flip(item.id)} />
                    {on && <span aria-hidden="true">✓</span>}
                    {item.text}
                    {status !== 'planned' && <>{' '}<span className={status === 'active' ? 'tsd-vh' : 'tsd-chip-st'}>{PLAN_STATUS_LABEL[status]}</span></>}
                  </label>
                  <RowMenu label={`Статус пункта «${item.text}»`} menuLabel="Статус пункта" busy={plan.busyId !== null}>
                    {(pick) => QUICK.map(([target, label]) => (
                      <RowMenuItem key={target} checked={status === target} onClick={pick(() => void plan.toggle(item, target))}>{label}</RowMenuItem>
                    ))}
                  </RowMenu>
                </span>
              );
            })}
          </div>
        </div>
      ))}
      {plan.error && <div className="tb-error" role="alert">{plan.error}</div>}
    </>
  );
}
