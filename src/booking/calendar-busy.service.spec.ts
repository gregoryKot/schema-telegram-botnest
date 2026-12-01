import { CalendarBusyService } from './calendar-busy.service';
import { calDavHealth } from './caldav-health';

const iv = (h: number) => ({
  start: new Date(Date.UTC(2026, 11, 1, h)),
  end: new Date(Date.UTC(2026, 11, 1, h + 1)),
});
const F = new Date('2026-12-01T00:00:00Z');
const T = new Date('2026-12-02T00:00:00Z');

function make(
  cd: Record<string, unknown> = {},
  g: Record<string, unknown> = {},
) {
  const calDav = {
    enabled: true,
    getBusyTimes: jest.fn(async () => [iv(9)]),
    debugCalendars: jest.fn(async () => ['Дом']),
    ...cd,
  };
  const google = {
    enabled: true,
    lastError: null as string | null,
    getBusyTimes: jest.fn(async () => [iv(12)]),
    ...g,
  };
  return {
    svc: new CalendarBusyService(calDav as never, google as never),
    calDav,
    google,
  };
}

describe('CalendarBusyService', () => {
  afterEach(() => calDavHealth.reset());

  it('сливает занятость обоих источников', async () => {
    const { svc } = make();
    const busy = await svc.getBusyTimes(F, T);
    expect(
      busy.map((i) => i.start.getUTCHours()).sort((a, b) => a - b),
    ).toEqual([9, 12]);
    expect(svc.enabled).toBe(true);
  });

  it('iCloud бросил — Google всё равно работает, и наоборот', async () => {
    const a = make({
      getBusyTimes: jest.fn(async () => Promise.reject(new Error('x'))),
    });
    expect(await a.svc.getBusyTimes(F, T)).toEqual([iv(12)]);
    const b = make(
      {},
      { getBusyTimes: jest.fn(async () => Promise.reject(new Error('x'))) },
    );
    expect(await b.svc.getBusyTimes(F, T)).toEqual([iv(9)]);
  });

  it('enabled — если включён хотя бы один источник', () => {
    expect(make({ enabled: false }, { enabled: false }).svc.enabled).toBe(
      false,
    );
    expect(make({ enabled: false }).svc.enabled).toBe(true);
    expect(make({}, { enabled: false }).svc.enabled).toBe(true);
  });

  it('ошибка называет упавший источник; здоровые не упоминаются', () => {
    const ok = make();
    expect(ok.svc.readErrorText()).toBeNull();

    const g = make({}, { lastError: 'HTTP 404' });
    expect(g.svc.readErrors()).toEqual([
      { source: 'google', detail: 'HTTP 404' },
    ]);
    expect(g.svc.readErrorText()).toBe('Google: HTTP 404');

    calDavHealth.noteFailure('auth', 'REPORT 403');
    const both = make({}, { lastError: 'HTTP 404' });
    expect(both.svc.readErrorText()).toBe(
      'iCloud: REPORT 403; Google: HTTP 404',
    );
  });

  it('выключенный источник с «хвостом» ошибки не считается упавшим', () => {
    calDavHealth.noteFailure('auth', 'REPORT 403');
    const { svc } = make(
      { enabled: false },
      { enabled: false, lastError: 'old' },
    );
    expect(svc.readErrorText()).toBeNull();
  });
});
