import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { decrypt } from '../utils/crypto';
import { localDate, localMidnightUTC } from '../utils/tz';
import { TherapyTasksService } from './therapy-tasks.service';
import { TherapyRelationsService } from './therapy-relations.service';
import { tracksStreakProgress } from './streak-window';
import { closeExpiredStreaks } from './streak-expire';
import { streakProgressMany } from './streak-progress-many';
import { taskView } from './task-view';
import { assignedTasks, diaryCount } from './therapy-tasks-view.queries';

// Терапевтский обзор задач одного клиента. Прогресс серии — streak-progress.ts
// (та же формула, что и в /tasks клиента), просрочку закрывает streak-expire.ts.
@Injectable()
export class TherapyTasksViewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tasksService: TherapyTasksService,
    private readonly relationsService: TherapyRelationsService,
  ) {}

  async getTasksForClient(therapistId: bigint, clientId: bigint) {
    // Одна граница доступа на весь therapy-контур (в том числе виртуальная
    // ветка с clientId: null, T4) — своей копии проверки здесь нет. Нет связи
    // → null, контроллер отвечает 403.
    try {
      await this.relationsService.assertHasClient(therapistId, clientId);
    } catch (e) {
      if (e instanceof Error && e.message === 'No active relation') return null;
      throw e;
    }
    if (clientId < 0n) {
      const tasks = await assignedTasks(this.prisma, therapistId, clientId);
      return tasks.map((task) => ({
        ...taskView(task),
        text: decrypt(task.text) ?? task.text,
        doneToday: undefined,
        progress: undefined,
      }));
    }
    const uid = clientId;
    const now = new Date();
    const tz = await this.tasksService.clientTimezone(uid);
    const today = localDate(tz, now);
    const startOfDay = localMidnightUTC(today, tz);

    const rows = await assignedTasks(this.prisma, therapistId, uid);
    const tasks = await closeExpiredStreaks(this.prisma, rows, tz, now);

    // Отметки за сегодня и прогресс серий — общими запросами на все задания.
    const types = new Set(tasks.map((t) => t.type));
    const tracked = tasks.filter(tracksStreakProgress);
    const [trackerToday, diaryToday, progress] = await Promise.all([
      types.has('tracker_streak')
        ? this.prisma.rating.count({ where: { userId: uid, date: today } })
        : 0,
      types.has('diary_streak')
        ? diaryCount(this.prisma, uid, today, startOfDay)
        : 0,
      streakProgressMany(this.prisma, uid, tracked, tz),
    ]);
    const progressById = new Map(tracked.map((t, i) => [t.id, progress[i]]));

    return tasks.map((task) => ({
      ...taskView(task),
      text: decrypt(task.text) ?? task.text,
      doneToday:
        task.type === 'tracker_streak'
          ? trackerToday > 0
          : task.type === 'diary_streak'
            ? diaryToday > 0
            : undefined,
      progress: progressById.get(task.id),
    }));
  }
}
