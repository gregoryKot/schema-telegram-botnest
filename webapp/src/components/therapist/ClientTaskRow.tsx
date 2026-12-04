import type { UserTask } from '../../api';
import { RowMenu, RowMenuItem } from '../RowMenu';
import { TaskProgressBar } from '../TaskProgressBar';
import { TaskStatusBadge } from '../TaskStatusBadge';
import { resolveTaskDisplayText } from '../../../../shared/src/tasks/taskTitle';
import { therapistClosesTask } from '../../../../shared/src/therapy/useTherapistTaskActions';
import { isOpenStatus, taskMeta, taskStatus } from './taskModel';
import { TaskArt } from './TabTitle';
import { TaskTitleText } from './TaskTitleText';

interface Props {
  task: UserTask;
  today: string;
  /** Название пункта плана, из которого задание: строка «из плана: … →». */
  planItem?: string;
  onOpenPlan?: () => void;
  busy?: boolean;
  onMarkDone?: () => void;
  /** Нет — строка без действий («Обзор»). */
  onDelete?: () => void;
}

/** Строка задания вкладки «Задания» и «Обзора» (общая task-row.css): знак, название со сроком (ярлык статуса — только у отличного от
 *  «В работе»), действия в слоте .cp-task-acts (узко — второй строкой, ClientTasksTab.layout.test.tsx); полоска дней серии — в строке срока. */
export function ClientTaskRow({ task: t, today, planItem, onOpenPlan, busy = false, onMarkDone, onDelete }: Props) {
  const status = taskStatus(t, today);
  return (
    <div className={`ds-card ds-card--row cp-task tb-task${status === 'done' ? ' cp-task--done' : ''}`}>
      <TaskArt task={t} pending={status !== 'done'} />
      <div className="cp-task-body">
        <div className="cp-task-title tb-task-text"><TaskTitleText task={t} /></div>
        <div className="tb-task-meta">
          <span className="tb-meta">{taskMeta(t, status, today)}</span>
          {status !== 'active' && <TaskStatusBadge status={status} paper />}
          {planItem !== undefined && (
            <button type="button" className="ds-link pl-source" onClick={onOpenPlan}>
              из плана: {planItem} →
            </button>
          )}
          {isOpenStatus(status) && <TaskProgressBar task={t} />}
        </div>
      </div>
      {onDelete && (
        <div className="cp-task-acts">
          {therapistClosesTask(t) && <button className="ds-btn ds-btn--sm ds-btn--secondary" disabled={busy} aria-busy={busy || undefined} onClick={onMarkDone}>Отметить выполненным</button>}
          <RowMenu label={`Действия с заданием «${resolveTaskDisplayText(t, 'full')}»`} menuLabel="Действия с заданием" busy={busy}>{(pick) => <RowMenuItem onClick={pick(onDelete)}>Удалить задание</RowMenuItem>}</RowMenu>
        </div>
      )}
    </div>
  );
}
