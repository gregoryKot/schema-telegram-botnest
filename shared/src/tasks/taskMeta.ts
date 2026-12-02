import type { UserTask } from '../apiTypes';
import { fmtDateFull } from '../utils/format';
import { longAgoLabel } from '../utils/longAgo';
import { momentDayKey } from '../utils/momentDate';
import { taskProgressLabel } from './taskProgress';
import type { TaskStatus } from './taskStatus';

/**
 * Подпись под заданием: у закрытых — когда закрыто (срок уже не важен, «до
 * …» у выполненного путало), у открытых — срок или дата назначения; у серии
 * — прогресс «1 из 7 дней», который клиент видит у себя полосой. С `today`
 * давно назначенное без срока получает давность: «назначено 7 мая · 7 месяцев назад».
 */
export function taskMeta(
  t: UserTask,
  status: TaskStatus,
  today?: string,
): string {
  const closedOn = t.completedAt ? momentDayKey(t.completedAt) : '';
  let head: string;
  if (status === 'done')
    head = closedOn ? `выполнено ${fmtDateFull(closedOn)}` : 'выполнено';
  else if (status === 'failed')
    head = closedOn ? `закрыто ${fmtDateFull(closedOn)}` : 'закрыто';
  else if (t.dueDate) head = `до ${fmtDateFull(t.dueDate)}`;
  else {
    const assigned = momentDayKey(t.createdAt);
    const ago = today ? longAgoLabel(assigned, today) : '';
    head = `назначено ${fmtDateFull(assigned)}${ago ? ` · ${ago}` : ''}`;
  }
  const progress = taskProgressLabel(t);
  return progress ? `${head} · ${progress}` : head;
}
