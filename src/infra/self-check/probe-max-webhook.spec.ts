import { maxWebhookProbe } from './probe-max-webhook';

const PROD = { NODE_ENV: 'production', MAX_BOT_TOKEN: 'tok' };

describe('maxWebhookProbe', () => {
  it('подписка есть — зелёная, нет — красная с тем, что делать', async () => {
    const ok = await maxWebhookProbe(PROD, () => Promise.resolve(true)).run();
    expect(ok.ok).toBe(true);
    const bad = await maxWebhookProbe(PROD, () => Promise.resolve(false)).run();
    expect(bad.ok).toBe(false);
    expect(bad.detail).toContain('сверить токен');
  });

  it('сбой запроса — красная, не бросает', async () => {
    const res = await maxWebhookProbe(PROD, () =>
      Promise.reject(new Error('network')),
    ).run();
    expect(res).toEqual({ ok: false, detail: 'MAX: network' });
  });

  it('без токена и вне прода — «не настроено», в сеть не ходит', async () => {
    const fetchOurs = jest.fn();
    for (const env of [{ NODE_ENV: 'production' }, { MAX_BOT_TOKEN: 'tok' }])
      expect(await maxWebhookProbe(env, fetchOurs).run()).toEqual({
        ok: true,
        detail: 'не настроено',
      });
    expect(fetchOurs).not.toHaveBeenCalled();
  });
});
