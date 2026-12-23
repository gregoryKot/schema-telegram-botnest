import { addPeriod } from './subscription.charges';

describe('addPeriod', () => {
  it.each([
    ['2027-01-31', 'month', '2027-02-28'],
    ['2028-01-31', 'month', '2028-02-29'],
    ['2027-01-30', 'month', '2027-02-28'],
    ['2028-01-30', 'month', '2028-02-29'],
    ['2027-03-31', 'month', '2027-04-30'],
    ['2026-12-31', 'month', '2027-01-31'],
    ['2027-02-28', 'month', '2027-03-28'],
    ['2028-02-29', 'year', '2029-02-28'],
    ['2027-05-15', 'year', '2028-05-15'],
  ] as const)('%s + %s → %s, время суток сохраняется', (from, period, to) => {
    const d = new Date(`${from}T21:30:00.000Z`);
    expect(addPeriod(d, period).toISOString()).toBe(`${to}T21:30:00.000Z`);
    expect(d.toISOString()).toBe(`${from}T21:30:00.000Z`);
  });
});
