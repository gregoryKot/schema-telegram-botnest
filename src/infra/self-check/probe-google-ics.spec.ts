import { googleIcsProbe } from './probe-google-ics';

const URL_ =
  'https://calendar.google.com/calendar/ical/x/private-SECRET/basic.ics';
const reply = (status: number, body = '') =>
  jest.fn(
    async () => new Response(body, { status }),
  ) as unknown as typeof fetch;

describe('googleIcsProbe', () => {
  it('нет env — выключено, не авария, запроса нет', async () => {
    const f = reply(200);
    expect(await googleIcsProbe({}, f).run()).toEqual({
      ok: true,
      detail: 'выключено',
    });
    expect(f).not.toHaveBeenCalled();
  });

  it('лента читается', async () => {
    const p = googleIcsProbe(
      { GOOGLE_CALENDAR_ICS_URL: URL_ },
      reply(200, 'BEGIN:VCALENDAR\r\nEND:VCALENDAR'),
    );
    expect((await p.run()).ok).toBe(true);
  });

  it('HTTP-ошибка и не-iCal — авария', async () => {
    const env = { GOOGLE_CALENDAR_ICS_URL: URL_ };
    expect((await googleIcsProbe(env, reply(404)).run()).detail).toContain(
      '404',
    );
    expect((await googleIcsProbe(env, reply(200, '<html>')).run()).ok).toBe(
      false,
    );
  });

  it('сбой сети не бросает и не светит адрес', async () => {
    const f = jest.fn(async () => {
      throw new Error(`connect ECONNREFUSED ${URL_}`);
    }) as unknown as typeof fetch;
    const res = await googleIcsProbe(
      { GOOGLE_CALENDAR_ICS_URL: URL_ },
      f,
    ).run();
    expect(res.ok).toBe(false);
    expect(res.detail).not.toContain('SECRET');
  });
});
