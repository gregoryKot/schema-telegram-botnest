import { describe, it, expect } from 'vitest';
import { monthBreakLabel } from './monthBreak';

describe('monthBreakLabel', () => {
  const today = '2026-12-03';
  it('нет разделителя внутри месяца и у первого дня нынешнего месяца', () => {
    expect(monthBreakLabel('2026-12-02', '2026-12-03', today)).toBeNull();
    expect(monthBreakLabel('2026-12-03', null, today)).toBeNull();
  });
  it('новый месяц — подпись в именительном', () => {
    expect(monthBreakLabel('2026-11-30', '2026-12-01', today)).toBe('ноябрь');
    expect(monthBreakLabel('2026-10-05', null, today)).toBe('октябрь');
  });
  it('прошлый год — с годом', () => {
    expect(monthBreakLabel('2025-12-30', '2026-01-02', today)).toBe('декабрь 2025');
  });
});
