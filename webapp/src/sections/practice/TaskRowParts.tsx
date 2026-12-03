// Части строки задания (TaskRow, b20): мета под названием — срок, «от терапевта», статус; «Готово» своего задания — круг 44
import { useState } from 'react';
import type { UserTask } from '../../api';
import { fmtDate, momentDayKey } from '../../utils/format';
import { SignArt } from '../../components/art/SignArt';
import { GlyphCheck } from '../../components/exercises/ExGlyphs';
import { TaskStatusBadge } from '../../components/TaskStatusBadge';
import type { TaskStatus } from '../../../../shared/src/tasks/taskStatus';

export function TaskRowMeta({ task, from, status, own }: { task: UserTask; from: boolean; status: TaskStatus | null; own?: boolean }) {
  const set = own ? momentDayKey(task.createdAt) : ''; // своя цель: «поставлена 7 ноября» — одинаковые названия различаются днём
  if (!task.dueDate && !from && !status && !set) return null;
  return (
    <div className="cp-task-meta">
      {set && <span>поставлена {fmtDate(set)}</span>}
      {task.dueDate && <span>до {fmtDate(task.dueDate)}</span>}
      {from && <span className="cp-task-from"><SignArt sign="talk" size="nav" />от терапевта</span>}
      {status && <TaskStatusBadge status={status} className="cp-task-status" />}
    </div>
  );
}

/** «Готово»: промис onComplete возвращает кнопку при сбое; слово — имя кнопки для чтения с экрана. */
export function TaskDoneButton({ onComplete }: { onComplete?: () => void | Promise<unknown> }) {
  const [completing, setCompleting] = useState(false);
  const complete = () => { setCompleting(true); void Promise.resolve(onComplete?.()).finally(() => setCompleting(false)); };
  return (
    <button
      type="button" className="cp-task-done" title="Готово"
      disabled={completing} aria-busy={completing || undefined}
      onClick={e => { e.stopPropagation(); complete(); }}
    >
      <GlyphCheck /><span className="cp-task-done-label">Готово</span>
    </button>
  );
}
