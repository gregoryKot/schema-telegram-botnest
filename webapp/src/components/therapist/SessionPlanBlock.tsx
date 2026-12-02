import '../../styles/therapist-path.css';
import type { UserId } from '../../api';
import type { PlanItem, PlanStatus } from '../../../../shared/src/therapy/plan/planItem';
import { useTr } from '../../utils/addressForm';
import { Skeleton } from '../Skeleton'; import { hueStyle } from '../../lib/tone';
import { PLAN_STATUS_LABEL } from './plan/planModel'; import { statusHue } from './plan/planStatusTone';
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

/** «Из плана» в форме итогов (#1522): отметка «работали» по пунктам плана; «Сделано» / «Отложить» — в меню «···», ярлык статуса — только у отличного от «намечено». Нет кандидатов — ничего. */
export function SessionPlanBlock({ clientId, selected, onChange, reloadKey }: Props) {
  const tr = useTr();
  const plan = useSessionPlan(clientId, reloadKey);
  if (plan.loading) {
    return (
      <section className="sw-block" aria-hidden>
        <Skeleton width={90} height={11} />
        {[78, 64, 70].map((w) => <Skeleton key={w} width={`${w}%`} height={44} />)}
      </section>
    );
  }
  if (plan.groups.length === 0) return null;
  const flip = (id: number) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const shown = (item: PlanItem): PlanStatus => plan.statuses[item.id] ?? (selected.includes(item.id) && item.status === 'planned' ? 'active' : item.status);
  return (
    <section className="sw-block" aria-label="Из плана">
      <div className="ds-label">Из плана</div>
      <p className="ds-sub">
        {tr('Отметь, над чем работали сегодня — план это запомнит.', 'Отметьте, над чем работали сегодня — план это запомнит.')}
      </p>
      {plan.groups.map((g) => (
        <div key={g.phaseId ?? 'none'} className="spb-group" role="group" aria-label={g.name ?? 'Без фазы'}>
          {plan.hasPath && <div className="tb-meta">{g.name ?? 'Без фазы'}{g.current && ' · сейчас'}</div>}
          {g.items.map((item) => {
            const status = shown(item);
            return (
              <div key={item.id} className="spb-row">
                <label className="ph-check">
                  <input type="checkbox" checked={selected.includes(item.id)} onChange={() => flip(item.id)} />
                  <span className="spb-text">{item.text}{status !== 'planned' && <>{' '}<span className="pp-tag" style={hueStyle(statusHue(status))}>{PLAN_STATUS_LABEL[status]}</span></>}</span>
                </label>
                <RowMenu label={`Статус пункта «${item.text}»`} menuLabel="Статус пункта" busy={plan.busyId !== null}>
                  {(pick) => QUICK.map(([target, label]) => (
                    <RowMenuItem key={target} checked={status === target} onClick={pick(() => void plan.toggle(item, target))}>{label}</RowMenuItem>
                  ))}
                </RowMenu>
              </div>
            );
          })}
        </div>
      ))}
      {plan.error && <div className="tb-error" role="alert">{plan.error}</div>}
    </section>
  );
}
