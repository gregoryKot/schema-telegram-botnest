import { describe, it, expect } from 'vitest';
import { longAgoLabel } from './longAgo';

describe('longAgoLabel', () => {
  it('давняя дата — сроком: до 30 дней пусто, дальше месяцы и годы', () => {
    expect(longAgoLabel('2026-11-03', '2026-12-02')).toBe('');
    expect(longAgoLabel('2026-11-02', '2026-12-02')).toBe('месяц назад');
    expect(longAgoLabel('2026-01-31', '2026-03-02')).toBe('месяц назад');
    expect(longAgoLabel('2026-05-07', '2026-12-02')).toBe('6 месяцев назад');
    expect(longAgoLabel('2026-05-01', '2026-12-02')).toBe('7 месяцев назад');
    expect(longAgoLabel('2026-09-20', '2026-12-02')).toBe('2 месяца назад');
    expect(longAgoLabel('2025-12-02', '2026-12-02')).toBe('год назад');
    expect(longAgoLabel('2024-06-01', '2026-12-02')).toBe('2 года назад');
    expect(longAgoLabel('2020-06-01', '2026-12-02')).toBe('6 лет назад');
    expect(longAgoLabel('2026-12-20', '2026-12-02')).toBe('');
    expect(longAgoLabel('мусор', '2026-12-02')).toBe('');
  });
});
