import type { UserTask } from '../../api';
import { resolveTaskDisplayText } from '../../../../shared/src/tasks/taskTitle';
import { taskStatus } from '../../../../shared/src/tasks/taskStatus';
import type { ClientTab } from './clientSheetTypes';

interface Props {
  /** Открытые задания в порядке вкладки; пусто — плитки нет. */
  open: readonly UserTask[];
  today: string;
  /** «Показ экрана»: просрочку клиенту не показываем. */
  sharing: boolean;
  onTab: (tab: ClientTab) => void;
}

/** Что задано: первое открытое задание словами, ниже — сколько ещё и сколько просрочено. */
export function OverviewTaskTile({ open, today, sharing, onTab }: Props) {
  if (open.length === 0) return null;
  const overdue = sharing ? 0 : open.filter((t) => taskStatus(t, today) === 'overdue').length;
  return (
    <li className="ds-card ds-card--tile ov-task">
      <h2>{open.length > 1 ? 'Задания' : 'Задание'}</h2>
      <button type="button" className="ov-node" onClick={() => onTab('tasks')}>
        <span className="ov-t">{resolveTaskDisplayText(open[0])}</span>
        {(open.length > 1 || overdue > 0) && (
          <span className="ov-foot">
            {open.length > 1 && <span>ещё {open.length - 1}</span>}
            {overdue > 0 && <b>просрочено: {overdue}</b>}
          </span>
        )}
      </button>
    </li>
  );
}
