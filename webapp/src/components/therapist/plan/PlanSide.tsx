import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { planWorkLine, type PlanWorkSummary } from '../../../../../shared/src/therapy/plan/planWork';
import { workedRows } from './planStatusTone';

interface Props {
  items: PlanItem[];
  work: Map<number, PlanWorkSummary>;
  /** Открыть запись сессии; нет — строки без тапа. */
  onOpenSession?: (noteId: number) => void;
}

/** «Что делали на сессиях» в правой колонке плана: данные те же, что у строк плана; нечего показать — блока нет. */
export function PlanSide({ items, work, onOpenSession }: Props) {
  const rows = workedRows(items, work);
  if (rows.length === 0) return null;
  return (
    <section className="pl-worked-block" aria-label="Что делали на сессиях">
      <div className="ds-label">Что делали на сессиях</div>
      <div className="pl-worked">
        {rows.map(({ item, summary }) => (
          <div key={item.id} className="pl-worked-row">
            <div className="pl-text">{item.text}</div>
            {onOpenSession
              ? <button type="button" className="ds-link pl-source pl-work" onClick={() => onOpenSession(summary.lastNoteId)}>{planWorkLine(summary)}</button>
              : <div className="ds-sub">{planWorkLine(summary)}</div>}
          </div>
        ))}
      </div>
    </section>
  );
}
