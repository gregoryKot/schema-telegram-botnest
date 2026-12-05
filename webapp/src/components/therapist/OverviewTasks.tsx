import { useState } from 'react';
import type { UserTask } from '../../api';
import { todayStr } from '../../utils/format';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { BlankChip, BlankRow, BlankRows } from './blank/BlankRow';
import { BlankSection } from './blank/BlankSection';
import { TASK_ROWS, moreLabel, overviewTasks } from './overviewTasksModel';
import { isOpenStatus, taskMeta, taskStatus } from './taskModel';
import { TaskArt } from './TabTitle';
import { TaskTitleText } from './TaskTitleText';

/** «Задания»: знак, название и срок справа (просрочено — цветом внимания); сверх пяти — «ещё N»; пусто — «Заданий нет». */
export function OverviewTasks({ tasks, onAll }: { tasks: readonly UserTask[]; onAll: () => void }) {
  const [all, setAll] = useState(false);
  const today = todayStr();
  const { openCount, rows } = overviewTasks(tasks, today);
  const done = rows.length - openCount;
  const hidden = all ? 0 : Math.max(0, rows.length - TASK_ROWS);
  return (
    <BlankSection sign="check" title="Задания" meta={rows.length > 0 ? openCount : undefined}>
      {rows.length === 0 && <p className="tcp-blank-quiet">Заданий нет</p>}
      <BlankRows>
        {rows.slice(0, rows.length - hidden).map((t) => {
          const status = taskStatus(t, today);
          return <BlankRow key={t.id} lead={<BlankChip hue={ENTITY_LOOK.task.hue}><TaskArt task={t} pending={status !== 'done'} /></BlankChip>} title={<TaskTitleText task={t} />}
            right={status === 'overdue' ? `срок прошёл ${taskMeta(t, status, today).replace(/^до /, '')}` : taskMeta(t, status, today)} att={status === 'overdue'} done={!isOpenStatus(status)} />;
        })}
      </BlankRows>
      {hidden > 0 && <button type="button" className="ds-link tcp-more tcp-blank-more" onClick={() => setAll(true)}>{moreLabel(hidden, done)}</button>}
      <button type="button" className="ds-link tcp-more tcp-blank-more" onClick={onAll}>Все задания</button>
    </BlankSection>
  );
}
