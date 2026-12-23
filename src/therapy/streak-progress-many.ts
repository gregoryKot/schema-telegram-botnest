import { PrismaService } from '../prisma/prisma.service';
import { localDate } from '../utils/tz';
import { StreakTaskLike, streakWindow } from './streak-window';

// Расчёт дней серии по отметкам клиента; один на одно задание
// (streak-progress.ts) и на список заданий у терапевта.

export type ProgressTask = StreakTaskLike & { type: string };

/**
 * Прогресс нескольких серий одного клиента: по запросу на источник, общий на
 * все задания (охватывает все их окна), а окно каждого режется уже в памяти.
 */
export async function streakProgressMany(
  prisma: PrismaService,
  userId: bigint,
  tasks: ProgressTask[],
  tz: string,
): Promise<number[]> {
  const items = tasks.map((task) => ({
    type: task.type,
    ...streakWindow(task, tz),
  }));
  // Охват окон заданий, читающих этот источник; таких нет — запроса нет.
  const span = (...types: string[]) => {
    const used = items.filter((i) => types.includes(sourceType(i.type)));
    if (used.length === 0) return null;
    return {
      date: {
        gte: used.map((i) => i.day).sort()[0],
        lt: used.map((i) => i.endDay).sort()[used.length - 1],
      },
      createdAt: {
        gte: new Date(Math.min(...used.map((i) => i.from.getTime()))),
        lt: new Date(Math.max(...used.map((i) => i.to.getTime()))),
      },
    };
  };
  const rating = span('tracker_streak');
  const schema = span('schema_diary', 'diary_streak');
  const mode = span('mode_diary', 'diary_streak');
  const gratitude = span('diary_streak');
  const select = { createdAt: true } as const;
  const [ratings, schemas, modes, thanks] = await Promise.all([
    rating
      ? prisma.rating.groupBy({
          by: ['date'],
          where: { userId, date: rating.date },
        })
      : [],
    schema
      ? prisma.schemaDiaryEntry.findMany({
          where: { userId, createdAt: schema.createdAt },
          select,
        })
      : [],
    mode
      ? prisma.modeDiaryEntry.findMany({
          where: { userId, createdAt: mode.createdAt },
          select,
        })
      : [],
    gratitude
      ? prisma.gratitudeDiaryEntry.findMany({
          where: { userId, date: gratitude.date },
          select: { date: true },
        })
      : [],
  ]);

  return items.map((item) => {
    const type = sourceType(item.type);
    const inDays = (rows: { date: string }[]) =>
      rows.map((r) => r.date).filter((d) => d >= item.day && d < item.endDay);
    // Дни, не записи: три записи за один день — один день серии.
    const inMoments = (rows: { createdAt: Date }[]) =>
      rows
        .filter((r) => r.createdAt >= item.from && r.createdAt < item.to)
        .map((r) => localDate(tz, r.createdAt));
    if (type === 'tracker_streak') return new Set(inDays(ratings)).size;
    if (type === 'schema_diary') return new Set(inMoments(schemas)).size;
    if (type === 'mode_diary') return new Set(inMoments(modes)).size;
    // diary_streak: день с любой записью (схемы, режима или благодарности)
    return new Set([
      ...inMoments(schemas),
      ...inMoments(modes),
      ...inDays(thanks),
    ]).size;
  });
}

/** Откуда берутся дни задания: незнакомый тип считается как diary_streak. */
function sourceType(type: string): string {
  return ['tracker_streak', 'schema_diary', 'mode_diary'].includes(type)
    ? type
    : 'diary_streak';
}
