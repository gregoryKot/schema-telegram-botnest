// Перевод окна правила между поясами: реальный момент приёма не сдвигается.
// Код не зависит от зоны процесса (Intl с явной зоной); CI гоняет сьюты ещё и
// под TZ=Australia/Sydney, а пары поясов ниже обходят знак смещения и DST.
import { convertRuleWindow } from './rule-timezone';
import { expandRuleForDay } from './rule-expand';

const WINTER = new Date('2026-12-12T12:00:00Z'); // суббота, Израиль UTC+2
const SUMMER = new Date('2026-07-11T12:00:00Z'); // суббота, Израиль UTC+3
const MON_6_9 = {
  dayOfWeek: 1,
  startHour: 6,
  startMinute: 0,
  endHour: 9,
  endMinute: 0,
};

describe('convertRuleWindow', () => {
  it('зимой 06:00 по Москве → 05:00 по Израилю, длина окна та же', () => {
    expect(
      convertRuleWindow(MON_6_9, 'Europe/Moscow', 'Asia/Jerusalem', WINTER),
    ).toEqual([
      { dayOfWeek: 1, startHour: 5, startMinute: 0, endHour: 8, endMinute: 0 },
    ]);
  });

  it('летом Москва и Израиль совпадают — окно не меняется', () => {
    expect(
      convertRuleWindow(MON_6_9, 'Europe/Moscow', 'Asia/Jerusalem', SUMMER),
    ).toEqual([MON_6_9]);
  });

  it('тот же пояс — без изменений', () => {
    expect(
      convertRuleWindow(MON_6_9, 'Asia/Jerusalem', 'Asia/Jerusalem', WINTER),
    ).toEqual([MON_6_9]);
  });

  it('уход за полночь назад меняет день недели', () => {
    const rule = {
      dayOfWeek: 1,
      startHour: 0,
      startMinute: 30,
      endHour: 0,
      endMinute: 50,
    };
    expect(
      convertRuleWindow(rule, 'Europe/Moscow', 'Asia/Jerusalem', WINTER),
    ).toEqual([
      {
        dayOfWeek: 0,
        startHour: 23,
        startMinute: 30,
        endHour: 23,
        endMinute: 50,
      },
    ]);
  });

  it('окно через полночь делится на два: до 24:00 и с 00:00 следующего дня', () => {
    const rule = {
      dayOfWeek: 1,
      startHour: 0,
      startMinute: 30,
      endHour: 2,
      endMinute: 0,
    };
    expect(
      convertRuleWindow(rule, 'Europe/Moscow', 'Asia/Jerusalem', WINTER),
    ).toEqual([
      {
        dayOfWeek: 0,
        startHour: 23,
        startMinute: 30,
        endHour: 24,
        endMinute: 0,
      },
      { dayOfWeek: 1, startHour: 0, startMinute: 0, endHour: 1, endMinute: 0 },
    ]);
  });

  // Пары: восток/запад, с DST и без, через линию суток.
  const PAIRS: [string, string][] = [
    ['Europe/Moscow', 'Asia/Jerusalem'],
    ['Asia/Jerusalem', 'Europe/Moscow'],
    ['Europe/Moscow', 'America/Los_Angeles'],
    ['Asia/Jerusalem', 'Australia/Sydney'],
    ['UTC', 'Asia/Jerusalem'],
  ];
  it.each(PAIRS)(
    '%s → %s: слоты ближайшего дня — те же моменты UTC',
    (from, to) => {
      for (const now of [WINTER, SUMMER]) {
        const base = { sessionDuration: 50, bufferMin: 10 };
        const rule = { ...MON_6_9, ...base, timezone: from };
        const monday = now === WINTER ? '2026-12-14' : '2026-07-13';
        const before = expandRuleForDay(rule, monday).map((s) =>
          s.startsAt.toISOString(),
        );
        const after = convertRuleWindow(rule, from, to, now).flatMap((w) => {
          const days = [-1, 0, 1].map((d) => {
            const dt = new Date(`${monday}T00:00:00Z`);
            dt.setUTCDate(dt.getUTCDate() + d);
            return dt.toISOString().slice(0, 10);
          });
          const day = days.find(
            (d) => new Date(`${d}T00:00:00Z`).getUTCDay() === w.dayOfWeek,
          )!;
          return expandRuleForDay({ ...w, ...base, timezone: to }, day).map(
            (s) => s.startsAt.toISOString(),
          );
        });
        expect(after).toEqual(before);
      }
    },
  );
});
