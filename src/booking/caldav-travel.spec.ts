// «Время в пути» iPhone и события броней в ответе iCloud (фикстура — синтетика
// по формату Apple, см. её .meta.json).
import { loadRecordedFixture } from '../test-support/recorded-fixture';
import { parseBusy } from './caldav-busy';
import { travelMs } from './caldav-travel';

const iso = (d: Date) => d.toISOString();

describe('parseBusy — «Время в пути» и события броней (запись iCloud)', () => {
  const busy = parseBusy(loadRecordedFixture('icloud-report-travel-time.xml'));

  it('тренировка 8:00–9:00 Иерусалим с дорогой 30 мин — занято с 7:30', () => {
    expect(iso(busy[0].start)).toBe('2026-12-15T05:30:00.000Z');
    expect(iso(busy[0].end)).toBe('2026-12-15T07:00:00.000Z');
    expect(busy[0].booking).toBeUndefined();
  });

  it('контроль: событие без дороги — ровно DTSTART–DTEND', () => {
    expect(iso(busy[1].start)).toBe('2026-12-15T08:00:00.000Z');
    expect(iso(busy[1].end)).toBe('2026-12-15T09:00:00.000Z');
  });

  it('событие брони (UID @schemehappens.ru) помечено booking', () => {
    expect(busy[2]).toMatchObject({
      booking: true,
      summary: 'Сессия (50 мин)',
    });
    expect(busy).toHaveLength(3);
  });
});

describe('travelMs', () => {
  const ev = (v: string) =>
    `BEGIN:VEVENT\nX-APPLE-TRAVEL-DURATION${v}\nEND:VEVENT`;
  it.each([
    [';VALUE=DURATION:PT1H15M', 75],
    [':PT45M', 45],
    [':P2D', 24 * 60], // потолок — сутки
    [':мусор', 0],
    [':-PT30M', 0],
  ])('%s → %i мин', (v, min) => expect(travelMs(ev(v))).toBe(min * 60_000));

  it('без свойства — 0; DURATION напоминания не путается с дорогой', () => {
    expect(
      travelMs(
        'BEGIN:VEVENT\nBEGIN:VALARM\nDURATION:PT15M\nEND:VALARM\nEND:VEVENT',
      ),
    ).toBe(0);
  });
});
