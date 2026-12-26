import { useState } from 'react';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { PlanItemForm } from '../PlanItemForm';
import { ItemMenu } from './ItemMenu';
import { ItemNotes } from './ItemNotes';
import { openOfAddress, openOfItem, type PlanDeps } from './planDeps';

export interface ListEntry {
  key: string;
  text: string;
  /** Пункт плана; дело из шаблона, которого в плане ещё нет, — без него (тогда `address`). */
  item?: PlanItem;
  address?: string;
  action?: { label: string; run: () => void };
  /** «Всё сделано»: слово «✓ сделано» лишнее. */
  hideWord?: boolean;
}

const WORD: Partial<Record<PlanItem['status'], string>> = { done: '✓ сделано', active: 'на сессии', postponed: 'отложено', dropped: 'не нужно' };

/** Строка списка фазы: название, тихое слово статуса, «+ на сессию» и «···». */
export function PlanListRow({ entry, deps }: { entry: ListEntry; deps: PlanDeps }) {
  const [editing, setEditing] = useState(false);
  const { item, action, text } = entry;
  const busy = deps.plan.busyId !== null;
  const open = item ? openOfItem(deps, item) : openOfAddress(deps, entry.address);
  const done = item?.status === 'done';
  const word = item && !entry.hideWord ? WORD[item.status] : undefined;
  if (editing && item) {
    return <li className="ps-row"><PlanItemForm initial={item.text} busy={busy} onSave={(t) => deps.plan.saveText(item.id, t)} onClose={() => setEditing(false)} /></li>;
  }
  return (
    <li className={`ps-row ps-row--list${done ? ' is-done' : ''}${item && item.id === deps.focusId ? ' is-focus' : ''}`}>
      <span className="ps-row-main">
        {open
          ? <button type="button" className="ps-open" onClick={open}>{text}<span aria-hidden>{'\u00a0›'}</span></button>
          : <span className="ps-text">{text}</span>}
        {item && <ItemNotes item={item} deps={deps} />}
      </span>
      {word && <span className="ps-word">{word}</span>}
      {action && <button type="button" className="ps-link" disabled={busy} aria-label={`${action.label}: ${text}`} onClick={action.run}>{action.label}</button>}
      <span className="ps-menu-slot">{item && <ItemMenu item={item} deps={deps} onEdit={() => setEditing(true)} />}</span>
    </li>
  );
}
