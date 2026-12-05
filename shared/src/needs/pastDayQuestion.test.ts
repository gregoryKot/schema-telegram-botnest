import { describe, expect, it } from 'vitest';
import { pastDayQuestion } from './pastDayQuestion';
import { getNeedData } from './needData';

describe('pastDayQuestion', () => {
  it('заменяет «сегодня» на «в тот день»', () => {
    expect(pastDayQuestion('Хватало ли тебе сегодня тепла?')).toBe(
      'Хватало ли тебе в тот день тепла?',
    );
  });
  it('после замены в вопросах всех потребностей нет «сегодня»', () => {
    for (const form of ['ty', 'vy'] as const)
      for (const d of Object.values(getNeedData(form)))
        expect(pastDayQuestion(d.question)).not.toMatch(/сегодня/);
  });
});
