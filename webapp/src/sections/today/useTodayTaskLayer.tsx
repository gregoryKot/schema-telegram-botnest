// Карточка задания на «Сегодня» и всё, что из неё открывается: упражнение и список заданий.
import { Suspense, useState } from 'react';
import type { UserTask } from '../../api';
import { useIsMobile } from '../../components/useIsMobile';
import { LoadFailedAlert } from '../../components/paper/LoadFailedAlert';
import '../../styles/today-task.css';
import { TaskCard, TaskCardSkeleton } from './TaskCard';
import { TasksHub } from './exerciseChunks';
import { TaskExerciseHost } from './TaskExerciseHost';
import { trackHomeTile } from './trackHomeTile';
import { useTodayTask } from './useTodayTask';

/** Трекер и «колесо» из задания: название задания идёт вместе с экраном. */
export interface TaskScreens {
  onOpenTaskTracker: (task?: UserTask) => void;
  onOpenChildhoodWheel: (task?: UserTask) => void;
}

interface Deps {
  refreshKey: number | undefined;
  onOpenTracker: () => void;
  reloadDiaries: () => void;
}

export function useTodayTaskLayer(screens: TaskScreens, { refreshKey, onOpenTracker, reloadDiaries }: Deps) {
  const [allTasks, setAllTasks] = useState(false);
  const phone = useIsMobile();
  const todo = useTodayTask(refreshKey, { onOpenTracker: screens.onOpenTaskTracker, onOpenChildhoodWheel: screens.onOpenChildhoodWheel });
  const { launcher } = todo;
  const shown = todo.pending || todo.task !== null;
  const reload = () => void todo.reload();
  const openAll = () => { trackHomeTile('tasks_all'); setAllTasks(true); };

  const card = todo.pending ? <TaskCardSkeleton /> : todo.task && (
    <TaskCard task={todo.task} more={todo.more} busy={todo.busy} done={todo.done} failed={todo.failed} onStart={todo.start} onAll={openAll} />
  );
  const layers = (
    <>
      <TaskExerciseHost open={launcher.open} run={launcher.run} onSaveFailed={launcher.saveFailed} onComplete={launcher.complete}
        onBack={() => { launcher.close(); reload(); reloadDiaries(); }} onOpenTracker={onOpenTracker} onOpenExercise={launcher.openExercise} backLabel="Назад" />
      {allTasks && (
        <Suspense fallback={null}>
          <TasksHub onClose={() => { setAllTasks(false); reload(); }} onTasksChanged={reload}
            onOpenTracker={screens.onOpenTaskTracker} onOpenChildhoodWheel={screens.onOpenChildhoodWheel} refreshKey={refreshKey} />
        </Suspense>
      )}
    </>
  );
  const alert = todo.loadFailed && <LoadFailedAlert title="Задания не загрузились." onRetry={todo.reload} />;
  return { shown, loaded: todo.loaded, loadFailed: todo.loadFailed, alert, shortMeta: shown && phone, card, layers };
}
