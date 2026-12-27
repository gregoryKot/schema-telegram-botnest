import type { UserTask } from '../../api';
import { FoldText } from './FoldText';
import { TaskTitleText } from './TaskTitleText';

/** Текст задания в строке вкладки «Задания»: длинный свёрнут. */
export function FoldedTaskTitle({ task }: { task: UserTask }) {
  return <FoldText length={task.text.length} what="задание"><TaskTitleText task={task} /></FoldText>;
}
