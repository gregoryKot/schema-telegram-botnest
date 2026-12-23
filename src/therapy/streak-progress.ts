import { PrismaService } from '../prisma/prisma.service';
import { ProgressTask, streakProgressMany } from './streak-progress-many';

// Прогресс задания-серии («заполнять N дней подряд»): сколько дней клиент
// отметился В ОКНЕ СЕРИИ (streak-window.ts). Формула одна на всех —
// streak-progress-many.ts: «1 из 7 дней» у клиента и терапевта (правило №4).
//
// Дни — по календарю клиента (notifyTimezone, по умолчанию Москва), как
// daysSinceActive (#898): в нём POST /api/rating кладёт оценку. До 2026-11-04
// окно было «последние N суток от сейчас»: клиент, который и так отмечался
// неделю, закрывал задание на 7 дней первой же оценкой в день назначения
// (docs/INCIDENTS.md).

export async function streakProgress(
  prisma: PrismaService,
  userId: bigint,
  task: ProgressTask,
  tz: string,
): Promise<number> {
  const [progress] = await streakProgressMany(prisma, userId, [task], tz);
  return progress;
}
