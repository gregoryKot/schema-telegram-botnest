import type { ReactNode } from 'react';
import { Skeleton } from '../Skeleton';
import type { useSessionPlan } from './useSessionPlan';

/** «Что сделали»: дела листа сессии отметками; `children` («что делали на сессии») стоят под ними. `expanded` — там карточки: подсказка про отметки остаётся у отметок. */
export function SessionPlanBlock({ plan, expanded, children }: { plan: ReturnType<typeof useSessionPlan>; expanded: boolean; children: ReactNode }) {
  const { loading, items } = plan;
  const has = items.length > 0;
  const hint = has && <p className={`tsd-done-hint${items.every(plan.checked) ? ' is-hidden' : ''}`}>Неотмеченное останется на следующую встречу</p>;
  return (
    <div className="tsd-done">
      {has && <div className="tsd-done-label">Что сделали</div>}
      <div className="tsd-done-row">
        {loading && (
          <div className="tsd-done-list tsd-done-skel" aria-hidden>
            {[0, 1].map((n) => <div key={n}><Skeleton width="100%" height={50} radius={16} /></div>)}
          </div>
        )}
        {has && (
          <div className="tsd-done-list" role="group" aria-label="Что сделали">
            {items.map((item) => (
              <button key={item.id} type="button" className="tsd-done-item" aria-pressed={plan.checked(item)} onClick={() => plan.toggle(item)}>
                <span className="tsd-done-mark" aria-hidden="true">
                  <svg viewBox="0 0 16 16" width="15" height="15"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                <span className="tsd-done-text">{item.text}</span>
              </button>
            ))}
          </div>
        )}
        {expanded && hint}
        {children}
      </div>
      {!expanded && hint}
      {plan.error && <div className="tb-error" role="alert">{plan.error}</div>}
    </div>
  );
}
