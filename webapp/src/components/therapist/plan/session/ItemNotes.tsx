import { PLAN_RUBRIC_LABEL, type PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { taskBadgeText } from '../planModel';
import type { PlanDeps } from './planDeps';

/** Тихая строка под пунктом: выдано ли заданием и повтор отметки, если она не дошла. */
export function ItemNotes({ item, deps }: { item: PlanItem; deps: PlanDeps }) {
  const badge = taskBadgeText(item);
  if (item.taskId == null && deps.plan.pendingLinks[item.id] != null) {
    return (
      <span className="ps-note" role="alert">
        <span className="tb-error">Задание создано, но не отметилось в плане</span>
        <button type="button" className="ps-link" disabled={deps.plan.busyId !== null} onClick={() => void deps.plan.retryLink(item.id)}>Повторить</button>
      </span>
    );
  }
  const note = [item.rubric === 'safety' ? PLAN_RUBRIC_LABEL.safety : null, badge].filter(Boolean).join(' · ');
  return note ? <span className="ps-note">{note}</span> : null;
}
