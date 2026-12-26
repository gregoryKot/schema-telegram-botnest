import { UserTask } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { decrypt } from '../utils/crypto';
import { localDate, localMidnightUTC } from '../utils/tz';
import { streakProgressMany } from './streak-progress-many';
import { tracksStreakProgress } from './streak-window';
import { taskView } from './task-view';

// «Отмечено сегодня» — одно для списка клиента и карточки у терапевта (правило №4).

export interface TodayMarks {
  tracker: number;
  schema: number;
  mode: number;
  gratitude: number;
}

/** Отметки клиента за его сегодняшний день; считаются только нужные заданиям. */
export async function todayMarks(
  prisma: PrismaService,
  userId: bigint,
  today: string,
  startOfDay: Date,
  types: ReadonlySet<string>,
): Promise<TodayMarks> {
  const need = (...of: string[]) => of.some((t) => types.has(t));
  const since = { userId, createdAt: { gte: startOfDay } };
  const [tracker, schema, mode, gratitude] = await Promise.all([
    need('tracker_streak')
      ? prisma.rating.count({ where: { userId, date: today } })
      : 0,
    need('diary_streak', 'schema_diary')
      ? prisma.schemaDiaryEntry.count({ where: since })
      : 0,
    need('diary_streak', 'mode_diary')
      ? prisma.modeDiaryEntry.count({ where: since })
      : 0,
    need('diary_streak')
      ? prisma.gratitudeDiaryEntry.count({ where: { userId, date: today } })
      : 0,
  ]);
  return { tracker, schema, mode, gratitude };
}

/** undefined — у этого типа задания дневной отметки нет. */
export function doneToday(type: string, m: TodayMarks): boolean | undefined {
  if (type === 'tracker_streak') return m.tracker > 0;
  if (type === 'schema_diary') return m.schema > 0;
  if (type === 'mode_diary') return m.mode > 0;
  if (type === 'diary_streak') return m.schema + m.mode + m.gratitude > 0;
  return undefined;
}

/** Задания клиента с отметкой за сегодня и прогрессом серий — общими запросами на все. */
export async function tasksWithProgress(
  prisma: PrismaService,
  userId: bigint,
  tasks: UserTask[],
  tz: string,
  now: Date,
) {
  const today = localDate(tz, now);
  const tracked = tasks.filter(tracksStreakProgress);
  const [marks, progress] = await Promise.all([
    todayMarks(
      prisma,
      userId,
      today,
      localMidnightUTC(today, tz),
      new Set(tasks.map((t) => t.type)),
    ),
    streakProgressMany(prisma, userId, tracked, tz),
  ]);
  const progressById = new Map(tracked.map((t, i) => [t.id, progress[i]]));
  return tasks.map((task) => ({
    ...taskView(task),
    text: decrypt(task.text) ?? task.text,
    doneToday: doneToday(task.type, marks),
    progress: progressById.get(task.id),
  }));
}
