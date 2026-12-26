import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { decrypt } from '../utils/crypto';
import { TherapyTasksService } from './therapy-tasks.service';
import { TherapyRelationsService } from './therapy-relations.service';
import { closeExpiredStreaks } from './streak-expire';
import { taskView } from './task-view';
import { assignedTasks } from './therapy-tasks-view.queries';
import { tasksWithProgress } from './done-today';
import { NoActiveRelationError } from './therapy-errors';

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
    // Одна граница доступа на весь therapy-контур (и виртуальная ветка, T4).
    // Нет связи → null, контроллер отвечает 403.
    try {
      await this.relationsService.assertHasClient(therapistId, clientId);
    } catch (e) {
      if (e instanceof NoActiveRelationError) return null;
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

    const rows = await assignedTasks(this.prisma, therapistId, uid);
    const tasks = await closeExpiredStreaks(this.prisma, rows, tz, now);

    return tasksWithProgress(this.prisma, uid, tasks, tz, now);
  }
}
