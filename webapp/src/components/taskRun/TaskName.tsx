import { useTr } from '../../utils/addressForm';
import { taskTitleText } from '../../sections/practice/taskTitleText';
import { useTaskRun, type TaskRun } from './taskRun';
import '../../styles/task-run.css';

// «Задание · название» над экраном. Обрезка до двух строк — только визуальная:
// скринридер читает текст целиком.
export function TaskName() {
  const run = useTaskRun();
  return run ? <Name run={run} /> : null;
}

function Name({ run }: { run: TaskRun }) {
  const tr = useTr();
  return (
    <p className="task-name">
      <span className="ds-label">Задание</span> {taskTitleText(run.task, tr)}
    </p>
  );
}
