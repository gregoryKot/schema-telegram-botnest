import { CalendarBusyService } from './calendar-busy.service';
import { calDavHealth } from './caldav-health';
import { CalendarUnavailableException } from './calendar-unavailable';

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
    lastOkAt: Date.now() as number | null,
    lastFailAt: null as number | null,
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
    calDavHealth.noteSuccess(Date.now() - 10_000);
    const ok = make();
    expect(ok.svc.readErrorText()).toBeNull();

    const g = make(
      {},
      { lastError: 'HTTP 404', lastFailAt: Date.now() + 60_000 },
    );
    expect(g.svc.readErrorText()).toBe('Google: HTTP 404');

    calDavHealth.noteFailure('auth', 'REPORT 403', Date.now() - 5000);
    const both = make(
      {},
      { lastError: 'HTTP 404', lastFailAt: Date.now() + 60_000 },
    );
    expect(both.svc.readErrorText()).toBe(
      'iCloud: REPORT 403; Google: HTTP 404',
    );
  });

  it('подключённый iCloud без единого чтения — «нет свежего удачного чтения»', () => {
    expect(make({}, { enabled: false }).svc.readErrorText()).toBe(
      'iCloud: нет свежего удачного чтения',
    );
  });

  it('выключенный источник с «хвостом» ошибки не считается упавшим', () => {
    calDavHealth.noteFailure('auth', 'REPORT 403', Date.now() - 5000);
    const { svc } = make(
      { enabled: false },
      { enabled: false, lastError: 'old' },
    );
    expect(svc.readErrorText()).toBeNull();
  });

  describe('getVerifiedBusyTimes', () => {
    it('свежие удачные чтения обоих источников — возвращает слитую занятость', async () => {
      calDavHealth.noteSuccess(Date.now() - 10_000);
      const { svc } = make();
      const busy = await svc.getVerifiedBusyTimes(F, T);
      expect(
        busy.map((i) => i.start.getUTCHours()).sort((a, b) => a - b),
      ).toEqual([9, 12]);
    });

    it('iCloud упал после удачного чтения — 503 CalendarUnavailableException', async () => {
      calDavHealth.noteSuccess(Date.now() - 10_000);
      calDavHealth.noteFailure('auth', 'REPORT 403', Date.now() - 5000);
      const { svc } = make();
      const err = await svc.getVerifiedBusyTimes(F, T).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(CalendarUnavailableException);
      expect((err as CalendarUnavailableException).getStatus()).toBe(503);
    });

    it('Google включён и не читается — 503', async () => {
      calDavHealth.noteSuccess(Date.now() - 10_000);
      const { svc } = make(
        {},
        { lastError: 'HTTP 404', lastFailAt: Date.now() + 60_000 },
      );
      await expect(svc.getVerifiedBusyTimes(F, T)).rejects.toBeInstanceOf(
        CalendarUnavailableException,
      );
    });

    it('выключенные источники не требуют чтения — занятость пуста, ошибки нет', async () => {
      const { svc } = make(
        { enabled: false, getBusyTimes: jest.fn(async () => []) },
        {
          enabled: false,
          lastOkAt: null,
          getBusyTimes: jest.fn(async () => []),
        },
      );
      await expect(svc.getVerifiedBusyTimes(F, T)).resolves.toEqual([]);
    });

    it('источник отклонил запрос — 503, а не пустая занятость', async () => {
      calDavHealth.noteSuccess(Date.now() - 10_000);
      const { svc } = make(
        {},
        { getBusyTimes: jest.fn(async () => Promise.reject(new Error('x'))) },
      );
      await expect(svc.getVerifiedBusyTimes(F, T)).rejects.toBeInstanceOf(
        CalendarUnavailableException,
      );
    });
  });
});
