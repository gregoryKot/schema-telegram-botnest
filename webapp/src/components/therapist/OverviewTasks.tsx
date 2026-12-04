import { useState } from 'react';
import type { UserTask } from '../../api';
import { todayStr } from '../../utils/format';
import { ClientTaskRow } from './ClientTaskRow';
import { GuideSection } from './guide/GuideSection';
import { TASK_ROWS, overviewTasks } from './overviewTasksModel';
import '../../styles/client-practice.css';
import '../../styles/therapist-notes.css';

/** «Задания» без листа: те же строки, что на вкладке «Задания», но без действий; сверх пяти — «ещё N». Нечего показать — «Заданий нет». */
export function OverviewTasks({ tasks, onAll }: { tasks: readonly UserTask[]; onAll: () => void }) {
  const [all, setAll] = useState(false);
  const today = todayStr();
  const { openCount, rows } = overviewTasks(tasks, today);
  const done = rows.length - openCount;
  const hidden = all ? 0 : Math.max(0, rows.length - TASK_ROWS);
  return (
    <GuideSection title={rows.length === 0 ? 'Задания' : `Задания · ${openCount}${done > 0 ? ` · сделано за неделю: ${done}` : ''}`}
      action={<button type="button" className="ds-link tcp-more" onClick={onAll}>Все задания</button>}>
      {rows.length === 0 && <p className="ds-empty">Заданий нет</p>}
      {rows.length > 0 && (
        <div className="tn-quiet"><div className="cp-task-list tb-task-list ttd-list">{rows.slice(0, rows.length - hidden).map((t) => <ClientTaskRow key={t.id} task={t} today={today} />)}</div></div>
      )}
      {hidden > 0 && <button type="button" className="ds-link tcp-more" onClick={() => setAll(true)}>ещё {hidden}</button>}
    </GuideSection>
  );
}
