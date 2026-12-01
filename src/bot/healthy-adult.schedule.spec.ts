import {
  catchUpSlot,
  DEFAULT_SCHEDULE,
  dueSlot,
  mskParts,
  nextPostAt,
  plannedOffset,
  postedInSlot,
  slotStartAt,
  type ChannelScheduleSettings,
} from './healthy-adult.schedule';

// Момент по МСК → UTC Date (МСК = UTC+3). 2026-07-20 — понедельник.
const msk = (hour: number, minute: number, day = 20): Date =>
  new Date(Date.UTC(2026, 6, day, hour - 3, minute));
const cfg = (p: Partial<ChannelScheduleSettings> = {}) => ({
  ...DEFAULT_SCHEDULE,
  ...p,
});
const exact = cfg({ exact: true });

describe('mskParts', () => {
  it('раскладывает UTC-момент по московскому времени (+3)', () => {
    const p = mskParts(new Date(Date.UTC(2026, 6, 20, 7, 15)));
    expect(p).toEqual({
      hour: 10,
      minute: 15,
      dateKey: '2026-07-20',
      isoDay: 1,
    });
  });

  it('переход через полночь МСК меняет дату и день недели', () => {
    const p = mskParts(new Date(Date.UTC(2026, 6, 19, 22, 30))); // вс 22:30 UTC
    expect(p.dateKey).toBe('2026-07-20');
    expect(p.isoDay).toBe(1);
    expect(p.hour).toBe(1);
  });

  it('воскресенье — 7', () => {
    expect(mskParts(msk(12, 0, 26)).isoDay).toBe(7);
  });
});

describe('plannedOffset', () => {
  it('внутри [0, 55) и детерминирована', () => {
    for (let d = 1; d <= 28; d++) {
      const key = `2026-07-${String(d).padStart(2, '0')}`;
      const o = plannedOffset(key, '09:00');
      expect(o).toBeGreaterThanOrEqual(0);
      expect(o).toBeLessThan(55);
      expect(o).toBe(plannedOffset(key, '09:00'));
    }
  });

  it('гуляет ото дня ко дню', () => {
    const v = Array.from({ length: 14 }, (_, i) =>
      plannedOffset(`2026-07-${String(i + 1).padStart(2, '0')}`, '09:00'),
    );
    expect(new Set(v).size).toBeGreaterThan(5);
  });

  it('не выходит за короткое окно слота', () => {
    for (let d = 1; d <= 28; d++)
      expect(
        plannedOffset(`2026-07-${String(d).padStart(2, '0')}`, 'x', 7),
      ).toBeLessThan(7);
  });
});

describe('dueSlot', () => {
  const off = plannedOffset('2026-07-20', '09:00');
  const atPlanned = msk(9 + Math.floor(off / 60), off % 60);

  it('вне окон — null', () => {
    expect(dueSlot(msk(13, 0), null, cfg())).toBeNull();
  });

  it('до запланированной минуты — null, с неё — время слота', () => {
    if (off > 0) expect(dueSlot(msk(9, off - 1), null, cfg())).toBeNull();
    expect(dueSlot(atPlanned, null, cfg())).toBe('09:00');
  });

  it('exact: выходит ровно в 09:00, раньше — нет', () => {
    expect(dueSlot(msk(8, 59), null, exact)).toBeNull();
    expect(dueSlot(msk(9, 0), null, exact)).toBe('09:00');
  });

  it('конец окна: 2 часа после начала слота — уже null', () => {
    expect(dueSlot(msk(10, 59), null, exact)).toBe('09:00');
    expect(dueSlot(msk(11, 0), null, exact)).toBeNull();
  });

  it('окно слота заканчивается на начале следующего', () => {
    const s = cfg({ exact: true, times: ['10:30', '09:00'] });
    expect(dueSlot(msk(10, 29), null, s)).toBe('09:00');
    expect(dueSlot(msk(10, 30), msk(9, 5), s)).toBe('10:30');
    expect(dueSlot(msk(10, 30), msk(10, 29), s)).toBe('10:30');
  });

  it('уже постили в слот сегодня (в т.ч. вручную) — null', () => {
    expect(dueSlot(atPlanned, msk(9, 1), exact)).toBeNull();
  });

  it('вчерашний пост не блокирует', () => {
    expect(dueSlot(msk(9, 0), msk(9, 5, 19), exact)).toBe('09:00');
  });

  it('утренний пост не блокирует вечерний слот', () => {
    expect(dueSlot(msk(18, 0), msk(9, 5), exact)).toBe('18:00');
  });

  it('пауза и неотмеченный день — null', () => {
    expect(
      dueSlot(msk(9, 0), null, cfg({ exact: true, paused: true })),
    ).toBeNull();
    // 20.07 — понедельник
    expect(
      dueSlot(msk(9, 0), null, cfg({ exact: true, days: [2, 3] })),
    ).toBeNull();
    expect(dueSlot(msk(9, 0, 21), null, cfg({ exact: true, days: [2] }))).toBe(
      '09:00',
    );
  });

  it('00:30 МСК: день недели берётся по МСК, а не по UTC', () => {
    // 00:30 МСК вторника = 21:30 UTC понедельника
    const s = cfg({ exact: true, times: ['00:00'], days: [2] });
    expect(dueSlot(msk(0, 30, 21), null, s)).toBe('00:00');
  });
});

describe('postedInSlot', () => {
  it('пост в окне слота сегодня — да; в другом слоте или вчера — нет', () => {
    expect(postedInSlot(msk(12, 0), msk(10, 59), '09:00', cfg())).toBe(true);
    expect(postedInSlot(msk(12, 0), msk(11, 0), '09:00', cfg())).toBe(false);
    expect(postedInSlot(msk(12, 0), msk(9, 5, 19), '09:00', cfg())).toBe(false);
    expect(postedInSlot(msk(12, 0), null, '09:00', cfg())).toBe(false);
    expect(postedInSlot(msk(12, 0), msk(9, 5), '07:00', cfg())).toBe(false);
  });
});

describe('catchUpSlot', () => {
  it('слот держится до начала следующего и до конца суток', () => {
    expect(catchUpSlot(msk(8, 30), cfg())).toBeNull(); // до первого слота
    expect(catchUpSlot(msk(9, 0), cfg())).toBe('09:00');
    expect(catchUpSlot(msk(17, 59), cfg())).toBe('09:00');
    expect(catchUpSlot(msk(18, 0), cfg())).toBe('18:00');
    expect(catchUpSlot(msk(23, 59), cfg())).toBe('18:00');
  });

  it('ночью (до 08:00) не досылаем, даже если слот в 00:00', () => {
    const s = cfg({ times: ['00:00'] });
    expect(catchUpSlot(msk(7, 59), s)).toBeNull();
    expect(catchUpSlot(msk(8, 0), s)).toBe('00:00');
  });

  it('пауза и неотмеченный день — null', () => {
    expect(catchUpSlot(msk(10, 0), cfg({ paused: true }))).toBeNull();
    expect(catchUpSlot(msk(10, 0), cfg({ days: [3] }))).toBeNull();
  });
});

describe('slotStartAt', () => {
  it('начало слота сегодня по МСК', () => {
    expect(slotStartAt(msk(12, 0), '09:30').toISOString()).toBe(
      '2026-07-20T06:30:00.000Z',
    );
  });
});

describe('nextPostAt', () => {
  it('пауза и пустые дни — null', () => {
    expect(nextPostAt(msk(8, 0), cfg({ paused: true }))).toBeNull();
    expect(nextPostAt(msk(8, 0), cfg({ days: [] }))).toBeNull();
  });

  it('exact: ближайший слот сегодня, затем вечерний, затем завтрашний', () => {
    expect(nextPostAt(msk(8, 0), exact)).toEqual(msk(9, 0));
    expect(nextPostAt(msk(9, 0), exact)).toEqual(msk(18, 0));
    expect(nextPostAt(msk(19, 0), exact)).toEqual(msk(9, 0, 21));
  });

  it('пропускает неотмеченные дни (пн → ближайший пт)', () => {
    expect(nextPostAt(msk(19, 0), cfg({ exact: true, days: [5] }))).toEqual(
      msk(9, 0, 24),
    );
  });

  it('единственный день — следующая неделя', () => {
    expect(
      nextPostAt(msk(10, 0), cfg({ exact: true, days: [1], times: ['09:00'] })),
    ).toEqual(msk(9, 0, 27));
  });

  it('случайная минута: совпадает с тем, когда dueSlot впервые скажет «пора»', () => {
    const next = nextPostAt(msk(8, 0), cfg())!;
    expect(dueSlot(next, null, cfg())).toBe('09:00');
    expect(dueSlot(new Date(next.getTime() - 60_000), null, cfg())).toBeNull();
  });
});
