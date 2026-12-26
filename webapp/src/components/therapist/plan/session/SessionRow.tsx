import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { ItemNotes } from './ItemNotes';
import { openOfItem, type PlanDeps } from './planDeps';

interface Props {
  item: PlanItem;
  deps: PlanDeps;
  /** Первое дело листа — крупно. */
  big: boolean;
  onRemove: () => void;
}

/** Дело на листе сессии: галочка «сделано», название (с «›» — лист справочника), «×». */
export function SessionRow({ item, deps, big, onRemove }: Props) {
  const { plan } = deps;
  const busy = plan.busyId !== null;
  const done = item.status === 'done';
  const open = openOfItem(deps, item);
  return (
    <li className={`ps-row${big ? ' is-big' : ''}${done ? ' is-done' : ''}${item.id === deps.focusId ? ' is-focus' : ''}`}>
      <label className="ps-check">
        <input type="checkbox" checked={done} disabled={busy} aria-label={`Сделано: ${item.text}`} onChange={() => void plan.setStatus(item, done ? 'active' : 'done')} />
      </label>
      <span className="ps-row-main">
        {open
          ? <button type="button" className="ps-open" onClick={open}>{item.text}<span aria-hidden>{'\u00a0›'}</span></button>
          : <span className="ps-text">{item.text}</span>}
        <ItemNotes item={item} deps={deps} />
      </span>
      {!done && <button type="button" className="ps-x" disabled={busy} aria-label={`Убрать с сессии: ${item.text}`} onClick={onRemove}>×</button>}
    </li>
  );
}
