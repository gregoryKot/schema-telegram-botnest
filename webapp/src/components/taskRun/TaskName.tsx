import { useTr } from '../../utils/addressForm';
import { taskTitleText } from '../../sections/practice/taskTitleText';
import { ClampText } from '../ClampText';
import { useTaskRun, type TaskRun } from './taskRun';
import '../../styles/task-run.css';

// «Задание · название» над экраном: две строки, длинное раскрывается.
export function TaskName() {
  const run = useTaskRun();
  return run ? <Name run={run} /> : null;
}

function Name({ run }: { run: TaskRun }) {
  const tr = useTr();
  return (
    <div className="task-name">
      <ClampText className="task-name-text"><span className="ds-label">Задание</span> {taskTitleText(run.task, tr)}</ClampText>
    </div>
  );
}
