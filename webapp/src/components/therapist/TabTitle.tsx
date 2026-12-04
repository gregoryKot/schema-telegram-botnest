import { TaskSign } from '../../sections/practice/TaskSign';
import type { UserTask } from '../../api';
import '../../styles/therapist-tabs.css';

/** Знак строки задания по его типу (TaskSign). */
export const TaskArt = ({ task, pending }: { task: Pick<UserTask, 'type' | 'text'>; pending?: boolean }) => <span className="pp-row-art"><TaskSign task={task} pending={pending} /></span>;

