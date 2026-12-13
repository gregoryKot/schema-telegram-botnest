// Мок discovery — тот же приём, что в caldav.service.spec.ts.
jest.mock('../../booking/caldav-discovery', () => ({
  listCalendars: jest.fn(),
}));

import { caldavProbe } from './probe-caldav';
import { calDavHealth } from '../../booking/caldav-health';
import { listCalendars } from '../../booking/caldav-discovery';
import { busySkips } from '../../booking/caldav-parse-skips';

const mockedListCalendars = listCalendars as jest.Mock;
const ENV = { APPLE_ID: 'me@icloud.com', APPLE_APP_PASSWORD: 'pass' };

const originalFetch = global.fetch;
// REPORT занятости после обнаружения — пустой 207 (чтение работает).
const reportOk = () =>
  Promise.resolve({ status: 207, ok: false, text: async () => '' });
afterEach(() => {
  global.fetch = originalFetch;
});

beforeEach(() => {
  global.fetch = jest.fn(reportOk) as never;
  calDavHealth.reset();
  busySkips.reset();
  mockedListCalendars.mockReset();
});

describe('caldavProbe', () => {
  it('не сконфигурирован (нет APPLE_ID/APPLE_APP_PASSWORD) — выключено, не авария', async () => {
    const res = await caldavProbe({}).run();
    expect(res).toEqual({ ok: true, detail: 'выключено' });
    expect(mockedListCalendars).not.toHaveBeenCalled();
  });

  it('явный APPLE_CALDAV_URL — автообнаружение пропускается', async () => {
    const res = await caldavProbe({
      ...ENV,
      APPLE_CALDAV_URL: 'https://p1.icloud.com/x/',
    }).run();
    expect(res.ok).toBe(true);
    expect(res.detail).toContain('APPLE_CALDAV_URL');
    expect(mockedListCalendars).not.toHaveBeenCalled();
  });

  it('обнаружение находит календари — ok, трекер остаётся закрытым', async () => {
    mockedListCalendars.mockResolvedValue([
      { url: 'https://p1.icloud.com/1/calendars/home/', name: 'Home' },
    ]);
    const res = await caldavProbe(ENV).run();
    expect(res).toEqual({ ok: true, detail: 'найдено календарей: 1' });
    expect(calDavHealth.snapshot().open).toBe(false);
  });

  // Fail-open разбора занятости не немой: что парсер не понял при последнем
  // чтении слотов, проба называет в деталях (оба исхода — здесь и выше).
  it('последнее чтение занятости что-то не разобрало — ok, счёт в деталях', async () => {
    mockedListCalendars.mockResolvedValue([
      { url: 'https://p1.icloud.com/1/calendars/home/', name: 'Home' },
    ]);
    busySkips.note({ recurring: 2, badStart: 1, badEnd: 0 });
    const res = await caldavProbe(ENV).run();
    expect(res.ok).toBe(true);
    expect(res.detail).toBe(
      'найдено календарей: 1; при последнем чтении занятости не разобрано ' +
        'событий: 3 (повторяющихся без разворота — 2, без понятного начала — 1); ' +
        'их часы могут остаться открытыми для записи',
    );
  });

  it('явный APPLE_CALDAV_URL — счёт непонятых событий тоже в деталях', async () => {
    busySkips.note({ recurring: 0, badStart: 0, badEnd: 4 });
    const res = await caldavProbe({
      ...ENV,
      APPLE_CALDAV_URL: 'https://p1.icloud.com/x/',
    }).run();
    expect(res.detail).toContain('с непонятным концом — 4');
  });

  it('последнее чтение разобрало всё — деталь без хвоста', async () => {
    mockedListCalendars.mockResolvedValue([
      { url: 'https://p1.icloud.com/1/calendars/home/', name: 'Home' },
    ]);
    busySkips.note({ recurring: 0, badStart: 0, badEnd: 0 });
    const res = await caldavProbe(ENV).run();
    expect(res).toEqual({ ok: true, detail: 'найдено календарей: 1' });
  });

  // Регресс 2026-09-13/16: пустой список молчал до трекера здоровья.
  it('обнаружение находит 0 календарей — не ok, открывает аварию в caldav-health', async () => {
    mockedListCalendars.mockResolvedValue([]);
    const res = await caldavProbe(ENV).run();
    expect(res.ok).toBe(false);
    expect(res.detail).toContain('не нашло ни одного календаря');
    expect(calDavHealth.snapshot()).toMatchObject({
      open: true,
      lastFailKind: 'empty',
    });
  });

  it('обнаружение падает с 403 — классифицируется как auth, открывает аварию', async () => {
    mockedListCalendars.mockRejectedValue(
      new Error('PROPFIND 403 https://caldav.icloud.com/ — forbidden'),
    );
    const res = await caldavProbe(ENV).run();
    expect(res.ok).toBe(false);
    expect(calDavHealth.snapshot()).toMatchObject({
      open: true,
      lastFailKind: 'auth',
    });
  });

  it('обнаружение падает по таймауту — классифицируется как timeout', async () => {
    mockedListCalendars.mockRejectedValue(
      new Error('The operation was aborted due to timeout'),
    );
    const res = await caldavProbe(ENV).run();
    expect(res.ok).toBe(false);
    expect(calDavHealth.snapshot().lastFailKind).toBe('timeout');
  });

  it('успех после открытой аварии закрывает её (side effect на общем трекере)', async () => {
    calDavHealth.noteFailure('auth', 'REPORT 403'); // открывает сразу
    mockedListCalendars.mockResolvedValue([
      { url: 'https://p1.icloud.com/1/calendars/home/', name: 'Home' },
    ]);
    await caldavProbe(ENV).run();
    expect(calDavHealth.snapshot().open).toBe(false);
  });

  // Обнаружение (caldav.icloud.com) живо, а партиционный хост календаря — нет:
  // раньше проба была зелёной и закрывала аварию, а админка писала «fetch failed».
  it('обнаружение ok, REPORT падает «fetch failed» — не ok, причина из cause, авария network', async () => {
    mockedListCalendars.mockResolvedValue([
      { url: 'https://p146-caldav.icloud.com/1/calendars/home/', name: 'Home' },
    ]);
    global.fetch = jest.fn(() =>
      Promise.reject(
        new TypeError('fetch failed', {
          cause: {
            code: 'ENOTFOUND',
            message: 'getaddrinfo ENOTFOUND p146-caldav.icloud.com',
          },
        }),
      ),
    ) as never;
    const res = await caldavProbe(ENV).run();
    expect(res.ok).toBe(false);
    expect(res.detail).toMatch(
      /^чтение: ENOTFOUND \(fetch failed: getaddrinfo/,
    );
    expect(calDavHealth.snapshot().lastFailKind).toBe('network');
  });
});
