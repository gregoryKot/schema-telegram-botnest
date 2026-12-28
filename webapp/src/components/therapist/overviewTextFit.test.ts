import { describe, it, expect } from 'vitest';
import { isLongPlan } from './overviewTextFit';

describe('длинные подписи набираются мельче', () => {
  it('пункт плана — длиннее 70 знаков', () => {
    expect(isLongPlan('Рескриптинг: вечер, когда ушёл отец')).toBe(false);
    expect(isLongPlan('Диалог на стульях: Требовательный Критик и уставшая часть, которая просит паузу')).toBe(true);
  });
});
