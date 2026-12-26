import type { ComponentProps } from 'react';
import { TrackerOverlay } from '../TrackerOverlay';
import { notifyTasksChanged } from '../../../../shared/src/tasks/tasksChanged';
import { TaskRunContext, type TaskRun } from './taskRun';

// Трекер, открытый из задания: название в шапке, а после каждой оценки серия перечитывается.
export function TaskTrackerOverlay({ taskRun, onSaved, ...props }: ComponentProps<typeof TrackerOverlay> & { taskRun: TaskRun | null }) {
  return (
    <TaskRunContext.Provider value={taskRun}>
      <TrackerOverlay {...props} onSaved={(...saved) => { onSaved?.(...saved); if (taskRun) notifyTasksChanged(); }} />
    </TaskRunContext.Provider>
  );
}
