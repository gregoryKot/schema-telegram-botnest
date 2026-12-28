import { describe, it, expect } from 'vitest';
import { planSize } from './overviewTextFit';

describe('длинный пункт плана набирается мельче', () => {
  it('до 40 знаков — крупно, дальше — мельче на телефоне, после 70 — везде', () => {
    expect(planSize('Рескриптинг: вечер, когда ушёл отец')).toBe('');
    expect(planSize('Заметить Требовательного Критика между встречами')).toBe(' is-mid');
    expect(planSize('Диалог на стульях: Требовательный Критик и уставшая часть, которая просит паузу')).toBe(' is-long');
  });
});
