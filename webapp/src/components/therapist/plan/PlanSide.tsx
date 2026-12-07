import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { planWorkLine, type PlanWorkSummary } from '../../../../../shared/src/therapy/plan/planWork';
import { BlankRow, BlankRows } from '../blank/BlankRow';
import { BlankSection } from '../blank/BlankSection';
import { workedRows } from './planStatusTone';

interface Props {
  items: PlanItem[];
  work: Map<number, PlanWorkSummary>;
  /** Открыть запись сессии; нет — строки без тапа. */
  onOpenSession?: (noteId: number) => void;
}

/** «Что делали на сессиях»: данные те же, что у строк плана; нечего показать — раздела нет. */
export function PlanSide({ items, work, onOpenSession }: Props) {
  const rows = workedRows(items, work);
  if (rows.length === 0) return null;
  return (
    <BlankSection sign="talk" title="Что делали на сессиях">
      <BlankRows>
        {rows.map(({ item, summary }) => (
          <BlankRow
            key={item.id} title={item.text} sub={planWorkLine(summary)}
            onClick={onOpenSession ? () => onOpenSession(summary.lastNoteId) : undefined}
          />
        ))}
      </BlankRows>
    </BlankSection>
  );
}
