// Ленивое закрытие просроченной серии — один код для /tasks клиента и
// обзоров психолога (хвост волны 3). Сквозные сценарии «психолог прочитал →
// клиент нашёл» — в therapy-tasks-view.service.spec.ts.
import { closeExpiredStreaks, isOpenTask } from './streak-expire';

const NOW = new Date('2026-11-05T09:00:00Z');
const task = (over: Record<string, unknown> = {}) => ({
  id: 1,
  userId: 5n,
  type: 'tracker_streak',
  done: null as boolean | null,
  completedAt: null as Date | null,
  targetDays: 3 as number | null,
  createdAt: new Date('2026-11-01T09:00:00Z'), // окно 1–3 ноября
  ...over,
});

function makePrisma(rows: Array<ReturnType<typeof task>>) {
  const updateMany = jest.fn(
    ({ where, data }: { where: { id: number; done: null }; data: object }) => {
      const hits = rows.filter((r) => r.id === where.id && r.done === null);
      hits.forEach((r) => Object.assign(r, data));
      return Promise.resolve({ count: hits.length });
    },
  );
  const dates = { value: [] as Array<{ date: string }> };
  const groupBy = jest.fn(() => Promise.resolve(dates.value));
  return {
    prisma: { userTask: { updateMany }, rating: { groupBy } } as never,
    updateMany,
    dates,
  };
}

describe('closeExpiredStreaks', () => {
  it('срок вышел — закрывает «не вышло» в БД и в ответе', async () => {
    const db = [task()];
    const { prisma, updateMany } = makePrisma(db);
    const [out] = await closeExpiredStreaks(
      prisma,
      [task()],
      'Europe/Moscow',
      NOW,
    );
    expect(out).toMatchObject({ done: false, completedAt: NOW });
    expect(db[0]).toMatchObject({ done: false, completedAt: NOW });
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 1, done: null },
      data: { done: false, completedAt: NOW },
    });
  });

  it('срок вышел, но прогресс полный (фон упал) — «выполнено», не «не вышло»', async () => {
    const db = [task()];
    const { prisma, updateMany, dates } = makePrisma(db);
    dates.value = [
      { date: '2026-11-01' },
      { date: '2026-11-02' },
      { date: '2026-11-03' },
    ];
    const [out] = await closeExpiredStreaks(
      prisma,
      [task()],
      'Europe/Moscow',
      NOW,
    );
    expect(out).toMatchObject({ done: true, completedAt: NOW });
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 1, done: null },
      data: { done: true, completedAt: NOW },
    });
  });

  it('в окне, без числа дней, уже закрытое — не трогает и не пишет', async () => {
    const { prisma, updateMany } = makePrisma([]);
    const rows = [
      task({ id: 1, createdAt: new Date('2026-11-04T09:00:00Z') }),
      task({ id: 2, targetDays: null }),
      task({
        id: 3,
        done: true,
        completedAt: new Date('2026-11-02T09:00:00Z'),
      }),
    ];
    const out = await closeExpiredStreaks(prisma, rows, 'Europe/Moscow', NOW);
    expect(out).toEqual(rows);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('без пояса (виртуальный клиент) — как есть', async () => {
    const { prisma, updateMany } = makePrisma([]);
    const rows = [task()];
    expect(await closeExpiredStreaks(prisma, rows, undefined, NOW)).toBe(rows);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('«выполнено», пришедшее между чтением и записью, не перетирается', async () => {
    const db = [
      task({ done: true, completedAt: new Date('2026-11-03T09:00:00Z') }),
    ];
    const { prisma } = makePrisma(db);
    await closeExpiredStreaks(prisma, [task()], 'Europe/Moscow', NOW);
    expect(db[0].done).toBe(true);
  });
});

// #1030, CI: строка без дефолта колонки (фейковая Prisma в e2e) приходит с
// done: undefined — она открыта, а не скрыта строгим `=== null`.
describe('isOpenTask', () => {
  it('нет отметки (null или undefined) — открыто; true/false — закрыто', () => {
    expect(
      [null, undefined, true, false].map((done) => isOpenTask({ done })),
    ).toEqual([true, true, false, false]);
  });
});
