import { useState } from 'react';
import type { SessionPick } from '../../../../../../shared/src/therapy/path/fillSession';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { PhaseAddItem } from '../path/PhaseAddItem';
import { PlanListRow } from './PlanListRow';
import { SessionRow } from './SessionRow';
import { SessionSheet } from './SessionSheet';
import { pickEntry } from './pickEntry';
import { SHEET_OPEN_MAX } from './sessionModel';
import type { PlanDeps } from './planDeps';

interface Props {
  eyebrow: string;
  deps: PlanDeps;
  onSheet: PlanItem[];
  /** Что можно взять в идущей фазе, по порядку. */
  candidates: SessionPick[];
  /** Что предложить на пустом листе. */
  offers: SessionPick[];
  phaseId: number | null;
  /** Заголовок пустого листа, когда взять нечего (вся фаза сделана или путь пройден); null — «Что возьмём?». */
  done: { title: string; lead: string } | null;
}

/** Содержимое главного листа: дела сессии, а без них — предложение, что взять. */
export function BoardSheet({ eyebrow, deps, onSheet, candidates, offers, phaseId, done }: Props) {
  const { plan } = deps;
  const [showDone, setShowDone] = useState(false);
  const todo = onSheet.filter((i) => i.status !== 'done');
  const done_ = onSheet.filter((i) => i.status === 'done');
  const removeOf = (item: PlanItem) => {
    const next = candidates.find((c) => c.kind !== 'item' || c.item.id !== item.id);
    // замена не нужна, если на листе и без неё больше трёх неотмеченных
    return next || todo.length > 1 ? () => void plan.swap(item, todo.length > SHEET_OPEN_MAX ? undefined : next, phaseId) : undefined;
  };
  const finished = todo.length === 0 && offers.length === 0 ? done : null;
  const folded = done_.length > 1;
  const row = (item: PlanItem, big: boolean) => <SessionRow key={item.id} item={item} deps={deps} big={big} onRemove={item.status === 'done' ? undefined : removeOf(item)} />;
  // пока предложений нет, отмеченное живёт в том же списке: галочка не теряет фокус
  const inline = offers.length === 0 && !folded;
  const list = inline ? [...todo, ...done_] : todo;
  let title = finished?.title;
  if (!title && todo.length === 0 && (offers.length > 0 || done_.length === 0)) title = 'Что возьмём на сессию?';
  return (
    <SessionSheet eyebrow={eyebrow} title={title} lead={finished?.lead}>
      {list.length > 0 && <ul className="ps-rows ps-rows--sheet">{list.map((item, n) => row(item, n === 0 && item.status !== 'done'))}</ul>}
      {offers.length > 0 && (
        <ul className="ps-rows ps-rows--sheet">
          {offers.map((pick) => { const e = pickEntry(pick, phaseId, deps); return <PlanListRow key={e.key} entry={e} deps={deps} />; })}
        </ul>
      )}
      {folded && (
        <button type="button" className="ps-link ps-done-toggle" aria-expanded={showDone} onClick={() => setShowDone((o) => !o)}>
          ✓ Сделано: {done_.length}
        </button>
      )}
      {done_.length > 0 && !inline && (!folded || showDone) && <ul className="ps-rows ps-rows--sheet">{done_.map((item) => row(item, false))}</ul>}
      <PhaseAddItem busy={plan.busyId !== null} onAdd={(text) => plan.addToPhase(phaseId, 'custom', text, 'active')} />
    </SessionSheet>
  );
}
