import { useState, type ReactNode } from 'react';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { PlanItemForm } from '../PlanItemForm';
import { ItemMenu } from './ItemMenu';
import { ItemNotes } from './ItemNotes';
import { openOfItem, type PlanDeps } from './planDeps';

interface Props {
  item: PlanItem;
  deps: PlanDeps;
  /** Первое дело листа — крупно. */
  big: boolean;
  /** «×»; нет — заменить нечем, вместо него меню пункта. */
  onRemove?: () => void;
}

/** Дело на листе сессии: галочка «сделано», название (с «›» — лист справочника), «×». */
export function SessionRow({ item, deps, big, onRemove }: Props) {
  const [editing, setEditing] = useState(false);
  const { plan } = deps;
  const busy = plan.busyId !== null;
  const done = item.status === 'done';
  const open = openOfItem(deps, item);
  let tail: ReactNode = null;
  if (!done) {
    tail = onRemove
      ? <button type="button" className="ps-x" disabled={busy} aria-label={`Убрать с сессии: ${item.text}`} onClick={onRemove}>×</button>
      : <ItemMenu item={item} deps={deps} onEdit={() => setEditing(true)} />;
  }
  if (editing) {
    return <li className="ps-row"><PlanItemForm initial={item.text} busy={busy} onSave={(t) => plan.saveText(item.id, t)} onClose={() => setEditing(false)} /></li>;
  }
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
      {tail}
    </li>
  );
}
