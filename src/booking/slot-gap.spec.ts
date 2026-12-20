import { PERSONAL_GAP_MIN, withPersonalGap } from './slot-gap';

const at = (s: string) => new Date(s);

describe('withPersonalGap', () => {
  it('личное событие удлиняется на 15 мин, событие брони — нет', () => {
    const [personal, booking] = withPersonalGap([
      { start: at('2026-12-15T05:00:00Z'), end: at('2026-12-15T06:00:00Z') },
      {
        start: at('2026-12-15T07:00:00Z'),
        end: at('2026-12-15T07:50:00Z'),
        booking: true,
      },
    ]);
    expect(PERSONAL_GAP_MIN).toBe(15);
    expect(personal.end).toEqual(at('2026-12-15T06:15:00Z'));
    expect(personal.start).toEqual(at('2026-12-15T05:00:00Z'));
    expect(booking.end).toEqual(at('2026-12-15T07:50:00Z'));
  });
});
