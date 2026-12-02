import { poolDaysLeft } from './healthy-adult.pool-rate';
import { DEFAULT_SCHEDULE } from './healthy-adult.schedule';

const cfg = (days: number[], times: string[]) => ({ days, times });

describe('poolDaysLeft', () => {
  it('по умолчанию (каждый день, два времени) — два поста в день', () => {
    expect(poolDaysLeft(5, DEFAULT_SCHEDULE)).toBe(2);
  });

  it('одна публикация в день — остаток хватает на столько же дней', () => {
    expect(poolDaysLeft(5, cfg([1, 2, 3, 4, 5, 6, 7], ['10:00']))).toBe(5);
  });

  it('пропущенные дни недели растягивают запас', () => {
    // пн, ср, пт по разу: 3 поста в неделю → 6 фраз на 14 дней
    expect(poolDaysLeft(6, cfg([1, 3, 5], ['10:00']))).toBe(14);
  });

  it('пустое расписание не даёт деления на ноль — считаем по умолчанию', () => {
    expect(poolDaysLeft(5, cfg([], []))).toBe(2);
  });

  it('строки расписания нет — по умолчанию', () => {
    expect(poolDaysLeft(5, null)).toBe(2);
  });

  it('пустой пул — ноль дней', () => {
    expect(poolDaysLeft(0, DEFAULT_SCHEDULE)).toBe(0);
  });
});
