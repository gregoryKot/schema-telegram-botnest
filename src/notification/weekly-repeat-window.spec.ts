import { localWeekWindow, widestWindow } from './weekly-repeat-window';

describe('localWeekWindow', () => {
  const monday = new Date('2026-11-30T09:23:00Z');
  const iso = (w: ReturnType<typeof localWeekWindow>) => ({
    sinceDate: w.sinceDate,
    untilDate: w.untilDate,
    since: w.since.toISOString(),
    until: w.until.toISOString(),
  });

  it('Москва: 7 дней до сегодняшнего понедельника, полночь по Москве', () => {
    expect(iso(localWeekWindow('Europe/Moscow', monday))).toEqual({
      sinceDate: '2026-11-23',
      untilDate: '2026-11-30',
      since: '2026-11-22T21:00:00.000Z',
      until: '2026-11-29T21:00:00.000Z',
    });
  });

  it('Сидней (летнее время, +11): те же дни, своя полночь', () => {
    expect(iso(localWeekWindow('Australia/Sydney', monday))).toEqual({
      sinceDate: '2026-11-23',
      untilDate: '2026-11-30',
      since: '2026-11-22T13:00:00.000Z',
      until: '2026-11-29T13:00:00.000Z',
    });
  });

  it('Гонолулу: в UTC понедельник, у человека воскресенье — окно на день раньше', () => {
    const w = localWeekWindow('Pacific/Honolulu', monday);
    expect([w.sinceDate, w.untilDate]).toEqual(['2026-11-22', '2026-11-29']);
  });

  it('край недели: воскресенье 14:00 UTC — в Сиднее уже понедельник, в UTC ещё нет', () => {
    const sunday = new Date('2026-11-29T14:00:00Z');
    expect(localWeekWindow('Australia/Sydney', sunday).untilDate).toBe(
      '2026-11-30',
    );
    expect(localWeekWindow('UTC', sunday).untilDate).toBe('2026-11-29');
  });

  it('пояс не распознан — окно по UTC', () => {
    expect(iso(localWeekWindow('Mars/Olympus', monday))).toEqual(
      iso(localWeekWindow('UTC', monday)),
    );
  });
});

describe('widestWindow', () => {
  it('накрывает окно любого пояса: от Киритимати (+14) до −12', () => {
    const now = new Date('2026-11-30T23:59:00Z');
    const wide = widestWindow(now);
    for (const tz of ['Pacific/Kiritimati', 'Etc/GMT+12', 'UTC']) {
      const w = localWeekWindow(tz, now);
      expect(w.since.getTime()).toBeGreaterThanOrEqual(wide.since.getTime());
      expect(w.sinceDate >= wide.sinceDate).toBe(true);
    }
  });
});
