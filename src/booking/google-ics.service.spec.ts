import { GoogleIcsService, icsErrorClass } from './google-ics.service';

const URL_ =
  'https://calendar.google.com/calendar/ical/x/private-SECRET/basic.ics';
const ICS = [
  'BEGIN:VCALENDAR',
  'BEGIN:VEVENT',
  'UID:a',
  'DTSTART:20261201T100000Z',
  'DTEND:20261201T110000Z',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');
const cfg = (url?: string) => ({ get: () => url }) as never;

describe('GoogleIcsService', () => {
  const realFetch = global.fetch;
  afterEach(() => {
    global.fetch = realFetch;
  });

  it('без env — пусто, без запросов и ошибок', async () => {
    global.fetch = jest.fn() as never;
    const s = new GoogleIcsService(cfg());
    expect(s.enabled).toBe(false);
    expect(await s.getBusyTimes(new Date(), new Date())).toEqual([]);
    expect(global.fetch).not.toHaveBeenCalled();
    expect(s.lastError).toBeNull();
  });

  it('читает ленту, второй запрос в пределах 60 с — из кэша', async () => {
    global.fetch = jest.fn(async () => new Response(ICS)) as never;
    const s = new GoogleIcsService(cfg(URL_));
    const from = new Date(Date.now() + 3_600_000);
    const to = new Date(from.getTime() + 3_600_000);
    await s.getBusyTimes(from, to);
    await s.getBusyTimes(from, to);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(s.lastError).toBeNull();
  });

  it('HTTP-ошибка — fail-open [] и lastError; восстановление снимает ошибку', async () => {
    const f = jest
      .fn()
      .mockResolvedValueOnce(new Response('no', { status: 404 }))
      .mockResolvedValue(new Response(ICS));
    global.fetch = f as never;
    const s = new GoogleIcsService(cfg(URL_));
    const from = new Date(Date.now() + 3_600_000);
    const to = new Date(from.getTime() + 3_600_000);
    expect(await s.getBusyTimes(from, to)).toEqual([]);
    expect(s.lastError).toBe('HTTP 404');
    // сбой кэшируется на 60 с, как у CalDAV; после TTL чтение повторяется
    const now = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(now + 61_000);
    await s.getBusyTimes(from, to);
    jest.restoreAllMocks();
    expect(s.lastError).toBeNull();
  });

  it('сетевой сбой не бросает и не светит секретный адрес', async () => {
    global.fetch = jest.fn(async () => {
      throw new Error(`fetch failed ${URL_}`);
    }) as never;
    const s = new GoogleIcsService(cfg(URL_));
    expect(await s.getBusyTimes(new Date(), new Date())).toEqual([]);
    expect(s.lastError).not.toContain('SECRET');
  });
});

describe('icsErrorClass', () => {
  it('не пропускает текст ошибки с куском секретного адреса', () => {
    const e = new TypeError(
      'fetch failed: /calendar/ical/x%40gmail.com/private-abc123/basic.ics',
    );
    expect(icsErrorClass(e)).toBe('сетевая ошибка');
  });
  it('различает таймаут и HTTP-статус', () => {
    const t = new Error('signal timed out');
    t.name = 'TimeoutError';
    expect(icsErrorClass(t)).toBe('таймаут');
    expect(icsErrorClass(new Error('HTTP 404'))).toBe('HTTP 404');
  });
});
