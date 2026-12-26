import type { ReactNode } from 'react';
import { PlanListRow, type ListEntry } from './PlanListRow';
import type { PlanDeps } from './planDeps';

/** Колонка «Ещё в этой фазе» / «Сделано в этой фазе» / «Без фазы». */
export function PlanList({ title, goal, entries, deps, children }: {
  title: string; goal?: string | null; entries: ListEntry[]; deps: PlanDeps; children?: ReactNode;
}) {
  return (
    <section className="ps-col" aria-label={title}>
      <h3 className="ps-h">{title}</h3>
      {goal && <p className="ps-goal">Цель фазы: {goal}</p>}
      <ul className="ps-rows">{entries.map((e) => <PlanListRow key={e.key} entry={e} deps={deps} />)}</ul>
      {children}
    </section>
  );
}
