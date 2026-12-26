import { useState, type ReactNode } from 'react';
import { PlanListRow, type ListEntry } from './PlanListRow';
import type { PlanDeps } from './planDeps';

/** Сколько строк фазы видно сразу. */
const SHOWN = 3;

/** Колонка «Ещё в этой фазе» / «Сделано в этой фазе» / «Без фазы»; `fold` — первые три строки и «Ещё N ›». */
export function PlanList({ title, goal, entries, deps, fold, children }: {
  title: string; goal?: string | null; entries: ListEntry[]; deps: PlanDeps; fold?: boolean; children?: ReactNode;
}) {
  // пункт из адреса под свёрткой раскрывает список
  const [open, setOpen] = useState(() => entries.slice(SHOWN).some((e) => e.item && e.item.id === deps.focusId));
  const shown = fold && !open ? entries.slice(0, SHOWN) : entries;
  const rest = entries.length - SHOWN;
  return (
    <section className="ps-col" aria-label={title}>
      <h3 className="ps-h">{title}</h3>
      {goal && <p className="ps-goal">Цель фазы: {goal}</p>}
      <ul className="ps-rows">{shown.map((e) => <PlanListRow key={e.key} entry={e} deps={deps} />)}</ul>
      {fold && rest > 0 && (
        <button type="button" className="ps-link ps-more" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? 'Свернуть' : `Ещё ${rest}\u00a0›`}
        </button>
      )}
      {children}
    </section>
  );
}
