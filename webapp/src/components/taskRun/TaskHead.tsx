import { TaskName } from './TaskName';
import { TaskOutcomeLine } from './TaskOutcomeLine';

/** Для листа без ExBar (тест на схемы): название задания и, на итоге, засчиталось ли. */
export function TaskHead({ saved }: { saved: boolean }) {
  return <><TaskName />{saved && <TaskOutcomeLine />}</>;
}
