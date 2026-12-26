import { doneToday, todayMarks } from './done-today';

const prisma = () => {
  const count = (n: number) => ({ count: jest.fn().mockResolvedValue(n) });
  return {
    rating: count(0),
    schemaDiaryEntry: count(0),
    modeDiaryEntry: count(2),
    gratitudeDiaryEntry: count(0),
  };
};

describe('отметка за сегодня', () => {
  it.each([
    ['mode_diary', true],
    ['schema_diary', false],
    ['diary_streak', true],
    ['tracker_streak', false],
    ['custom', undefined],
  ])('%s при записи только в дневнике режимов → %s', (type, expected) => {
    expect(
      doneToday(type, { tracker: 0, schema: 0, mode: 1, gratitude: 0 }),
    ).toBe(expected);
  });

  it('считает только таблицы, нужные заданиям', async () => {
    const db = prisma();
    const marks = await todayMarks(
      db as never,
      1n,
      '2026-01-01',
      new Date(0),
      new Set(['mode_diary']),
    );
    expect(marks.mode).toBe(2);
    expect(db.rating.count).not.toHaveBeenCalled();
    expect(db.schemaDiaryEntry.count).not.toHaveBeenCalled();
  });
});
