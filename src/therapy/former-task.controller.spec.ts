import { ForbiddenException } from '@nestjs/common';
import { FormerTaskController } from './former-task.controller';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuthRequest } from '../api/request-utils';
import { FormerTaskService } from './former-task.service';

// Тонкий контроллер: логика и граница доступа — в former-therapist-task.ts (спек рядом).
const req = { webUser: { userId: 500n } } as unknown as AuthRequest;

function make(
  tasks: { id: number; userId: bigint; assignedBy: bigint | null }[],
) {
  const prisma = {
    scheduledNotification: {
      findMany: jest.fn(() => Promise.resolve([])),
      updateMany: jest.fn(),
    },
    $transaction: (fn: (tx: unknown) => Promise<unknown>) => fn(prisma),
    therapyRelation: {
      count: jest.fn(({ where }: { where: { status: unknown } }) =>
        Promise.resolve(where.status === 'ended' ? 1 : 0),
      ),
    },
    userTask: {
      findMany: jest.fn(() => Promise.resolve(tasks)),
      findFirst: jest.fn(
        ({ where }: { where: { id: number; userId: bigint } }) =>
          Promise.resolve(
            tasks.find((t) => t.id === where.id && t.userId === where.userId) ??
              null,
          ),
      ),
      deleteMany: jest.fn(() => Promise.resolve({ count: 1 })),
    },
  } as unknown as PrismaService;
  return {
    ctrl: new FormerTaskController(new FormerTaskService(prisma)),
    prisma,
  };
}

describe('FormerTaskController', () => {
  it('GET tasks/former: id заданий бывшего терапевта, своя цель не попадает', async () => {
    const { ctrl } = make([
      { id: 1, userId: 500n, assignedBy: 10n },
      { id: 2, userId: 500n, assignedBy: null },
    ]);
    expect(await ctrl.removableTasks(req)).toEqual([1]);
  });

  it('DELETE tasks/:id/former: стирает своё задание бывшего терапевта', async () => {
    const { ctrl, prisma } = make([{ id: 1, userId: 500n, assignedBy: 10n }]);
    expect(await ctrl.removeFormerTask(req, '1')).toEqual({ ok: true });
    expect(prisma.userTask.deleteMany).toHaveBeenCalled();
  });

  it('DELETE: несуществующее и чужое задание — 403', async () => {
    const { ctrl } = make([{ id: 1, userId: 999n, assignedBy: 10n }]);
    await expect(ctrl.removeFormerTask(req, '1')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(ctrl.removeFormerTask(req, '77')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
