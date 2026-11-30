// Дни серии schema_diary / mode_diary — календарные дни клиента, не записи.
import { streakProgress } from './streak-progress';

const task = (type: string) => ({
  type,
  createdAt: new Date('2026-11-01T09:00:00Z'),
  targetDays: 3,
  completedAt: null,
});
const prismaWith = (createdAts: string[]) => {
  const findMany = jest.fn(() =>
    Promise.resolve(createdAts.map((c) => ({ createdAt: new Date(c) }))),
  );
  return {
    schemaDiaryEntry: { findMany },
    modeDiaryEntry: { findMany },
  } as never;
};

describe.each(['schema_diary', 'mode_diary'])('streakProgress %s', (type) => {
  it('три записи в один день — один день', async () => {
    const p = prismaWith([
      '2026-11-02T06:00:00Z',
      '2026-11-02T08:00:00Z',
      '2026-11-02T10:00:00Z',
    ]);
    expect(await streakProgress(p, 5n, task(type), 'Europe/Moscow')).toBe(1);
  });

  it('записи в разные дни по календарю клиента — разные дни', async () => {
    // 20:30Z и 21:30Z — в Москве 23:30 2-го и 00:30 3-го
    const p = prismaWith(['2026-11-02T20:30:00Z', '2026-11-02T21:30:00Z']);
    expect(await streakProgress(p, 5n, task(type), 'Europe/Moscow')).toBe(2);
  });
});
