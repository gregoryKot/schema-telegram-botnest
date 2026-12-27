import { describe, it, expect } from 'vitest';
import { hasLongWord, isLongPlan } from './overviewTextFit';

describe('длинные подписи набираются мельче', () => {
  it('пункт плана — длиннее 70 знаков', () => {
    expect(isLongPlan('Рескриптинг: вечер, когда ушёл отец')).toBe(false);
    expect(isLongPlan('Диалог на стульях: Требовательный Критик и уставшая часть, которая просит паузу')).toBe(true);
  });
  it('режим — по самому длинному слову, а не по всей подписи', () => {
    expect(hasLongWord('Требовательный Критик')).toBe(true);
    expect(hasLongWord('Отстранённый Защитник')).toBe(false);
  });
});
