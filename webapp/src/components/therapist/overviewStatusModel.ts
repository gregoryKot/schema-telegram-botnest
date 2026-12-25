// Строка статуса «Обзора»: что важно перед встречей одной тихой строкой. Часть без данных не попадает в строку.
import type { UserTask } from '../../../../shared/src/apiTypes';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { overviewTasks } from './overviewTasksModel';

export interface StatusPart {
  text: string;
  /** Просрочка — темнее и жирнее остального, без красного. */
  strong?: boolean;
}

interface Input {
  tasks: readonly UserTask[];
  today: string;
}

/** «5 заданий ждут» · «2 просрочено». Индекс дня — в «Между сессиями», давность сессии — в заголовке «Прошлая сессия». */
export function overviewStatus({ tasks, today }: Input): StatusPart[] {
  const parts: StatusPart[] = [];
  const { openCount: n, overdueCount } = overviewTasks(tasks, today);
  if (n > 0) parts.push({ text: `${n} ${pluralRu(n, 'задание', 'задания', 'заданий')} ${pluralRu(n, 'ждёт', 'ждут', 'ждут')}` });
  if (overdueCount > 0) parts.push({ text: `${overdueCount} просрочено`, strong: true });
  return parts;
}
