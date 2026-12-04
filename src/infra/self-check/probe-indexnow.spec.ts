import { indexNowProbe, judgeLastSubmit } from './probe-indexnow';

const KEY = 'a1b2c3d4e5f6a7b8';
const env = { INDEXNOW_KEY: KEY };
const okGet = jest.fn(async () => ({
  status: 200,
  text: async () => `${KEY}\n`,
}));
const none = () => ({ at: null, results: [] });

describe('indexNowProbe', () => {
  it('нет ключа — не настроено, без сети', async () => {
    const get = jest.fn();
    const r = await indexNowProbe({}, { get, last: none }).run();
    expect(r).toEqual({ ok: true, detail: 'не настроено (нет INDEXNOW_KEY)' });
    expect(get).not.toHaveBeenCalled();
  });

  it('файл ключа на обоих хостах — ok', async () => {
    const r = await indexNowProbe(env, { get: okGet, last: none }).run();
    expect(r.ok).toBe(true);
    expect(okGet).toHaveBeenCalledWith(`https://schemehappens.ru/${KEY}.txt`);
    expect(okGet).toHaveBeenCalledWith(`https://kotlarewski.gr/${KEY}.txt`);
  });

  it('хост отдаёт SPA вместо ключа — красная', async () => {
    const get = jest.fn(async () => ({
      status: 200,
      text: async () => '<!doctype html>',
    }));
    const r = await indexNowProbe(env, { get, last: none }).run();
    expect(r.ok).toBe(false);
    expect(r.detail).toContain('поисковик не примет пинг');
  });

  it('хост не ответил — красная, не бросает', async () => {
    const get = jest.fn(async () => {
      throw new Error('ECONNRESET');
    });
    const r = await indexNowProbe(env, { get, last: none }).run();
    expect(r).toMatchObject({ ok: false });
    expect(r.detail).toContain('ECONNRESET');
  });
});

describe('judgeLastSubmit', () => {
  const at = new Date('2026-12-04T10:00:00Z');
  it('отказ площадки по ключу — красная', () => {
    const r = judgeLastSubmit({
      at,
      results: [
        {
          endpoint: 'https://yandex.com/indexnow',
          host: 'schemehappens.ru',
          urls: 1,
          status: 403,
        },
      ],
    });
    expect(r.ok).toBe(false);
    expect(r.detail).toContain('yandex.com → schemehappens.ru HTTP 403');
  });

  it('принято — зелёная с кодами', () => {
    const r = judgeLastSubmit({
      at,
      results: [
        {
          endpoint: 'https://api.indexnow.org/indexnow',
          host: 'kotlarewski.gr',
          urls: 1,
          status: 202,
        },
      ],
    });
    expect(r).toEqual({
      ok: true,
      detail: 'последний пинг 2026-12-04T10:00: api.indexnow.org 202',
    });
  });
});
