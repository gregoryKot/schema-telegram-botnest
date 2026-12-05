import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { decrypt } from '../utils/crypto';
import { localDate, localMidnightUTC } from '../utils/tz';
import { TherapyTasksService } from './therapy-tasks.service';
import { TherapyRelationsService } from './therapy-relations.service';
import { tracksStreakProgress } from './streak-window';
import { closeExpiredStreaks } from './streak-expire';

// Терапевтский обзор задач одного клиента. Стрик-прогресс не пересчитывается заново — берётся из
// TherapyTasksService.getStreakProgress (та же формула, что и в /tasks
// самого клиента), просроченную серию закрывает тот же streak-expire.ts.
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
      const tasks = await this.prisma.userTask.findMany({
        where: { userId: clientId, assignedBy: therapistId },
        orderBy: { createdAt: 'desc' },
      });
      return tasks.map((task) => ({
        ...task,
        text: decrypt(task.text) ?? task.text,
        userId: clientId,
        assignedBy: therapistId,
        doneToday: undefined,
        progress: undefined,
      }));
    }
    const uid = clientId;
    const now = new Date();
    const tz = await this.tasksService.clientTimezone(uid);
    const today = localDate(tz, now);
    const startOfDay = localMidnightUTC(today, tz);

    const rows = await this.prisma.userTask.findMany({
      where: { userId: uid, assignedBy: therapistId },
      orderBy: { createdAt: 'desc' },
    });
    const tasks = await closeExpiredStreaks(this.prisma, rows, tz, now);

    return Promise.all(
      tasks.map(async (task) => {
        let doneToday: boolean | undefined;
        let progress: number | undefined;
        if (task.type === 'tracker_streak') {
          doneToday = await this.prisma.rating
            .count({ where: { userId: uid, date: today } })
            .then((c) => c > 0);
        } else if (task.type === 'diary_streak') {
          const [s, m, g] = await Promise.all([
            this.prisma.schemaDiaryEntry.count({
              where: { userId: uid, createdAt: { gte: startOfDay } },
            }),
            this.prisma.modeDiaryEntry.count({
              where: { userId: uid, createdAt: { gte: startOfDay } },
            }),
            this.prisma.gratitudeDiaryEntry.count({
              where: { userId: uid, date: today },
            }),
          ]);
          doneToday = s + m + g > 0;
        }
        if (tracksStreakProgress(task)) {
          progress = await this.tasksService.getStreakProgress(uid, task, tz);
        }
        return {
          ...task,
          text: decrypt(task.text) ?? task.text,
          userId: uid,
          assignedBy: task.assignedBy ?? null,
          doneToday,
          progress,
        };
      }),
    );
  }
}
