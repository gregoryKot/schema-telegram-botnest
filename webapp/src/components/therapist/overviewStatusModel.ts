// Строка статуса «Обзора»: что важно перед встречей одной тихой строкой. Часть без данных не попадает в строку.
import type { TherapistNote, UserTask } from '../../../../shared/src/apiTypes';
import { fmtIndex } from '../../../../shared/src/needs/dayIndex';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { overviewTasks } from './overviewTasksModel';
import { indexShift, latestNote, pastLabel } from './overviewWorkModel';

export interface StatusPart {
  text: string;
  /** Просрочка — темнее и жирнее остального, без красного. */
  strong?: boolean;
}

interface Input {
  notes: readonly TherapistNote[];
  tasks: readonly UserTask[];
  /** История индекса клиента с приложением; у офлайн-клиента её нет — null. */
  history: readonly { date: string; index: number | null }[] | null;
  today: string;
}

/** «прошлая сессия 6 дней назад» · «5 заданий ждут» · «2 просрочено» · «индекс 4,4 → 6,8» (с даты прошлой сессии). */
export function overviewStatus({ notes, tasks, history, today }: Input): StatusPart[] {
  const parts: StatusPart[] = [];
  const last = latestNote(notes);
  const ago = last ? pastLabel(last.date, today) : '';
  if (ago) parts.push({ text: `прошлая сессия ${ago}` });
  const { openCount: n, overdueCount } = overviewTasks(tasks, today);
  if (n > 0) parts.push({ text: `${n} ${pluralRu(n, 'задание', 'задания', 'заданий')} ${pluralRu(n, 'ждёт', 'ждут', 'ждут')}` });
  if (overdueCount > 0) parts.push({ text: `${overdueCount} просрочено`, strong: true });
  const shift = history ? indexShift(history, last?.date ?? null) : null;
  if (shift) parts.push({ text: `индекс ${fmtIndex(shift.from)} → ${fmtIndex(shift.to)}` });
  return parts;
}
