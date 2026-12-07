import { useState } from 'react';
import type { UserTask } from '../../api';
import { todayStr } from '../../utils/format';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { BlankChip, BlankRow, BlankRows } from './blank/BlankRow';
import { BlankSection } from './blank/BlankSection';
import { OverviewQuietLine } from './OverviewQuietLine';
import { TASK_ROWS, moreLabel, overviewTasks } from './overviewTasksModel';
import { isOpenStatus, taskStatus } from './taskModel'; import { taskDueLabel } from './tasksTabModel';
import { TaskArt } from './TabTitle';
import { TaskTitleText } from './TaskTitleText';

/** «Задания»: знак, название, срок справа (просрочено — цветом внимания); сверх пяти — «ещё N»; тап — задание (`?task=`). Пусто — тихая строка «Заданий нет · Дать задание». */
export function OverviewTasks({ tasks, onAll, onOpen, onAssign }: { tasks: readonly UserTask[]; onAll: () => void; onOpen?: (id: number) => void; onAssign: () => void }) {
  const [all, setAll] = useState(false);
  const today = todayStr();
  const { openCount, rows } = overviewTasks(tasks, today);
  const done = rows.length - openCount;
  const hidden = all ? 0 : Math.max(0, rows.length - TASK_ROWS);
  if (rows.length === 0) return <OverviewQuietLine text="Заданий нет" action="Дать задание" onAction={onAssign} />;
  return (
    <BlankSection sign="check" title="Задания" meta={openCount}>
      <BlankRows>
        {rows.slice(0, rows.length - hidden).map((t) => {
          const status = taskStatus(t, today);
          return <BlankRow key={t.id} lead={<BlankChip hue={ENTITY_LOOK.task.hue}><TaskArt task={t} pending={status !== 'done'} /></BlankChip>} title={<TaskTitleText task={t} />}
            right={taskDueLabel(t, status, today)} att={status === 'overdue'} done={!isOpenStatus(status)} onClick={onOpen && (() => onOpen(t.id))} />;
        })}
      </BlankRows>
      {hidden > 0 && <button type="button" className="ds-link tcp-more tcp-blank-more" onClick={() => setAll(true)}>{moreLabel(hidden, done)}</button>}
      <button type="button" className="ds-link tcp-more tcp-blank-more" onClick={onAll}>Все задания</button>
    </BlankSection>
  );
}
