// Шов «запросил → прошёл / снял / ушёл → сообщение не уходит» (№31): payload из
// requestYsq читает тот же гейт, что и очередь перед отправкой.
import {
  createFakeTable,
  type Row,
} from '../test-support/fake-prisma.spec-helper';
import { YsqService } from '../bot/ysq.service';
import { NotificationService } from '../notification/notification.service';
import { holdBeforeSend } from '../telegram/telegram.schedule-queue.gate';
import { requestYsq } from './ysq-request';

const [T, T2, C] = [10n, 11n, 20n];

function setup() {
  const prisma: any = {
    userTask: createFakeTable([], { defaults: { done: null } }),
    therapyRelation: createFakeTable(
      [T, T2].map((therapistId, i): Row => ({
        id: i + 1,
        therapistId,
        clientId: C,
        status: 'active',
      })),
    ),
    ysqResult: createFakeTable(),
    ysqResultHistory: createFakeTable(),
    user: { findUnique: jest.fn().mockResolvedValue({ firstName: 'Анна' }) },
    $executeRaw: jest.fn(),
    $transaction: (arg: unknown) =>
      typeof arg === 'function'
        ? (arg as (tx: unknown) => unknown)(prisma)
        : Promise.all(arg as Promise<unknown>[]),
  };
  const queue = new NotificationService(prisma);
  const sent: object[] = [];
  const cancelOne = jest.fn();
  const notifications = {
    schedule: jest.fn((_u, _t, _at, payload: object) => {
      sent.push(payload);
      return Promise.resolve();
    }),
    cancelOne,
    isTherapistTaskLive: queue.isTherapistTaskLive.bind(queue),
  };
  const relations = { assertHasClient: jest.fn() };
  const request = (from: bigint) =>
    requestYsq({ prisma, notifications, relations } as never, from, C);
  const held = (payload: object) =>
    holdBeforeSend(
      notifications as never,
      { id: 1, userId: C, type: 'ysq_requested', payload, sendAt: new Date() },
      { tz: 'Europe/Moscow', start: 0, end: 0, form: null } as never,
    );
  return { prisma, sent, cancelOne, request, held };
}

describe('запрос YSQ в очереди уведомлений', () => {
  it('тест пройден → строка снимается, а не отправляется', async () => {
    const { prisma, sent, cancelOne, request, held } = setup();
    await request(T);
    await expect(held(sent[0])).resolves.toBe(false);
    await new YsqService(prisma).saveYsqResult(C, [1]);
    await expect(held(sent[0])).resolves.toBe(true);
    expect(cancelOne).toHaveBeenCalledWith(1);
  });

  it('запрос снят терапевтом → не уходит', async () => {
    const { prisma, sent, request, held } = setup();
    await request(T);
    await prisma.userTask.deleteMany({ where: { userId: C, assignedBy: T } });
    await expect(held(sent[0])).resolves.toBe(true);
  });

  it('два терапевта: у каждого своё сообщение; ушедшего — не уходит', async () => {
    const { prisma, sent, request, held } = setup();
    await request(T);
    await request(T2);
    expect(sent).toHaveLength(2);
    await prisma.therapyRelation.update({
      where: { id: 1 },
      data: { status: 'ended' },
    });
    await expect(held(sent[0])).resolves.toBe(true);
    await expect(held(sent[1])).resolves.toBe(false);
  });
});
