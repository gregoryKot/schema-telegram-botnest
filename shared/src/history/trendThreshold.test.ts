import { describe, expect, it } from 'vitest';
import {
  TREND_MIN_RATINGS,
  TREND_STEP,
} from './trendThreshold';
import {
  TREND_MIN_RATINGS as BACK_MIN,
  TREND_STEP as BACK_STEP,
  weeklyTrend,
} from '../../../src/utils/trend-threshold';

describe('порог тренда: бэк = фронт', () => {
  it('константы совпадают', () => {
    expect(BACK_MIN).toBe(TREND_MIN_RATINGS);
    expect(BACK_STEP).toBe(TREND_STEP);
  });
  it('по одной оценке в неделе — тренда нет', () => {
    expect(weeklyTrend([9], [3])).toBeNull();
    expect(weeklyTrend([9, 9], [3])).toBeNull();
    expect(weeklyTrend([], [])).toBeNull();
  });
  it('хватает данных — растёт / ровно / падает', () => {
    expect(weeklyTrend([9, 9], [3, 3])).toBe('↑');
    expect(weeklyTrend([5, 5], [5, 5])).toBe('→');
    expect(weeklyTrend([2, 2], [6, 6])).toBe('↓');
  });
});
