// Группы полного списка заданий (AllTasksOverlay, b20): «От терапевта», «Мои цели», «Выполнено» — как на «Практиках».
// «Выполнено» свёрнуто, пока есть активные; строки истории остаются в DOM (hidden), смок ищет их и там (e2e-browser/support/clientTasks.ts).
import { useState } from 'react';
import type { UserTask } from '../../api';
import { RemoveFormerTask, useFormerTasks } from './RemoveFormerTask';
import { TaskRow } from '../practice/TaskRow';
import { TaskSign } from '../practice/TaskSign';
import type { TaskGroups } from '../practice/taskListModel';
import { GlyphChevron } from '../../components/exercises/ExGlyphs';
import { fmtDate, momentDayKey } from '../../utils/format';
import { resolveTaskDisplayText } from '../../../../shared/src/tasks/taskTitle';
import { taskStatus } from '../../../../shared/src/tasks/taskStatus';
import { TaskStatusBadge } from '../../components/TaskStatusBadge';
import { pluralRu as plural } from '../../../../shared/src/utils/pluralRu';
import { glueSpaces } from '../../../../shared/src/utils/typo';
import { Disclosure, type DisclosureClasses } from '../../../../shared/src/components/Disclosure';

// Раскрывашка «Выполнено» — общая Disclosure; keepMounted держит строки истории в DOM под hidden.
const DONE: DisclosureClasses = { root: 'sk-group sk-task-group sk-done-group', btn: 'sk-done-toggle', label: 'sk-group-title', chev: 'sk-done-chev', body: 'sk-list' };

interface Props {
  groups: TaskGroups;
  today: string;
  phone: boolean;
  onOpen: (task: UserTask) => void;
  onComplete: (task: UserTask) => void | Promise<unknown>;
}
export function TaskListGroups({ groups, today, phone, onOpen, onComplete }: Props) {
  const former = useFormerTasks();
  const active = groups.therapist.length + groups.mine.length;
  // Хранится только явный выбор: «свёрнуто, пока есть активные» считается на каждом рендере (последнее «Готово» раскрывает историю).
  const [toggled, setToggled] = useState<boolean | null>(null);
  const doneOpen = toggled ?? active === 0;
  const kill = (t: UserTask) => <RemoveFormerTask id={t.id} former={former} />;
  const row = (t: UserTask, cta: string) => (
    <div key={t.id} className="sk-task-slot">
      <TaskRow task={t} mark={t.assignedBy !== null} compact={phone} cta={cta}
        status={taskStatus(t, today)} onOpen={() => onOpen(t)} onComplete={() => onComplete(t)} />{kill(t)}
    </div>
  );
  const n = groups.mine.length;
  return (
    <>
      {groups.therapist.length > 0 && (
        <section className="sk-group sk-task-group">
          <div className="ds-head-row">
            <h2 className="sk-group-title">От терапевта</h2>
            <span className="ds-sub">{groups.therapist.length} {plural(groups.therapist.length, 'задание', 'задания', 'заданий')}</span>
          </div>
          <div className="sk-list">{groups.therapist.map(t => row(t, 'начать →'))}</div>
        </section>
      )}
      {n > 0 && (
        <section className="sk-group sk-task-group">
          <div className="ds-head-row">
            <h2 className="sk-group-title">Мои цели</h2>
            <span className="ds-sub">{n} {plural(n, 'активная', 'активные', 'активных')}</span>
          </div>
          <div className="sk-list">{groups.mine.map(t => row(t, 'открыть →'))}</div>
        </section>
      )}
      {groups.done.length > 0 && (
        <Disclosure classes={DONE} title="Выполнено" sub={<span className="ds-sub">{groups.done.length}</span>}
          chev={<GlyphChevron />} open={doneOpen} onToggle={() => setToggled(!doneOpen)} keepMounted>
          {groups.done.map(t => (
            <div key={t.id} className="sk-task-slot"><div className="ds-card ds-card--row sk-task is-past">
              <span className="pp-row-art"><TaskSign task={t} /></span>
              <div className="sk-task-main">
                <div className="sk-task-text">{glueSpaces(resolveTaskDisplayText(t, 'compact'))}</div>
                <div className="sk-task-meta">
                  <TaskStatusBadge status={taskStatus(t, today)} />
                  {t.completedAt && <span>{fmtDate(momentDayKey(t.completedAt))}</span>}
                </div>
              </div>
            </div>{kill(t)}</div>
          ))}
        </Disclosure>
      )}
    </>
  );
}
