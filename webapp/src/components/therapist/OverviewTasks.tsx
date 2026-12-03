import { useState } from 'react';
import type { UserTask } from '../../api';
import { resolveTaskDisplayText } from '../../../../shared/src/tasks/taskTitle';
import { todayStr } from '../../utils/format';
import { OverviewSheet } from './OverviewSheet';
import { TASK_ROWS, overviewTasks, taskStatusText } from './overviewTasksModel';

/** Лист «Задания», справа число несделанных: строка на задание со статусом; сверх пяти — «ещё N». Нечего показать — «Заданий нет». */
export function OverviewTasks({ tasks }: { tasks: readonly UserTask[] }) {
  const [all, setAll] = useState(false);
  const { openCount, rows } = overviewTasks(tasks, todayStr());
  if (rows.length === 0) return <OverviewSheet kind="tasks" title="Заданий нет" />;
  const hidden = all ? 0 : Math.max(0, rows.length - TASK_ROWS);
  return (
    <OverviewSheet kind="tasks" title="Задания" aside={<span className="ov2-sheet-count">{openCount}</span>}>
      <ul className="ov2-rows">
        {rows.slice(0, rows.length - hidden).map((t) => (
          <li key={t.id} className="ov2-row">
            <span className="ds-list-title">{resolveTaskDisplayText(t, 'compact')}</span>
            <span className="ds-sub ov2-row-side">{taskStatusText(t)}</span>
          </li>
        ))}
      </ul>
      {hidden > 0 && <button type="button" className="ds-link ov2-act" onClick={() => setAll(true)}>ещё {hidden}</button>}
    </OverviewSheet>
  );
}
