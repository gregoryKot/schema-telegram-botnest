import { groupByHost, isRejected, submitIndexNow } from './indexnow.client';

describe('groupByHost', () => {
  it('делит адреса по хостам, отбрасывает дубли и мусор', () => {
    const g = groupByHost([
      'https://schemehappens.ru/a',
      'https://kotlarewski.gr/',
      'https://schemehappens.ru/a',
      'не адрес',
    ]);
    expect([...g.entries()]).toEqual([
      ['schemehappens.ru', ['https://schemehappens.ru/a']],
      ['kotlarewski.gr', ['https://kotlarewski.gr/']],
    ]);
  });
});

describe('submitIndexNow', () => {
  it('шлёт каждый хост в Яндекс и api.indexnow.org с ключом и keyLocation', async () => {
    const fetch = jest.fn(async () => ({ status: 202 }));
    const res = await submitIndexNow(
      ['https://schemehappens.ru/articles/x', 'https://kotlarewski.gr/'],
      'k'.repeat(32),
      fetch,
    );
    expect(fetch).toHaveBeenCalledTimes(4);
    const calls = fetch.mock.calls as unknown as [string, RequestInit][];
    expect(calls.map((c) => c[0]).sort()).toEqual([
      'https://api.indexnow.org/indexnow',
      'https://api.indexnow.org/indexnow',
      'https://yandex.com/indexnow',
      'https://yandex.com/indexnow',
    ]);
    const body = JSON.parse(calls[0][1].body as string);
    expect(body).toEqual({
      host: 'schemehappens.ru',
      key: 'k'.repeat(32),
      keyLocation: `https://schemehappens.ru/${'k'.repeat(32)}.txt`,
      urlList: ['https://schemehappens.ru/articles/x'],
    });
    expect(calls[0][1].signal).toBeDefined(); // таймаут
    expect(res.every((r) => r.status === 202)).toBe(true);
  });

  it('сбой сети не бросает: status null и причина', async () => {
    const fetch = jest.fn(async () => {
      throw new Error('ETIMEDOUT');
    });
    const res = await submitIndexNow(
      ['https://schemehappens.ru/'],
      'k'.repeat(8),
      fetch,
    );
    expect(res).toHaveLength(2);
    expect(res[0]).toMatchObject({ status: null, detail: 'ETIMEDOUT' });
  });

  it('403 и 422 — отказ по ключу, 200/202/429 — нет', () => {
    expect([403, 422].map(isRejected)).toEqual([true, true]);
    expect([200, 202, 429, null].map(isRejected)).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});
