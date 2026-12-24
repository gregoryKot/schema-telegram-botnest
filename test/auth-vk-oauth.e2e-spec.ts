// e2e SMOKE: вход через VK ID — редирект на площадку, отказы и успешный колбэк.
// Ответы VK подменены на fetch: внешней сети нет.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';

const HOST = 'schemehappens.ru';
const WEB = `https://${HOST}`;
process.env.VK_APP_ID = '111222';
process.env.VK_REDIRECT_URI = `${WEB}/api/auth/vk/callback`;

describe('e2e smoke: VK OAuth', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];
  const VK_ID = '990000000017';

  const dropVkUser = async () => {
    const rows = await prisma.authProvider.findMany({
      where: { provider: 'vk', providerId: VK_ID },
    });
    const ids = rows.map((r: { userId: bigint }) => r.userId);
    await prisma.authProvider.deleteMany({ where: { userId: { in: ids } } });
    await prisma.webSession.deleteMany({ where: { userId: { in: ids } } });
    await cleanupOwnershipFixtures(prisma, ids);
  };

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await dropVkUser();
  });

  afterEach(() => jest.restoreAllMocks());

  afterAll(async () => {
    await dropVkUser();
    await app.close();
  });

  const anon = () => request(app.getHttpServer());

  /** Шаг 1: куки шага и state, каким его увидел бы VK. */
  async function start() {
    const res = await anon().get('/api/auth/vk').set('Host', HOST);
    const location = new URL(res.headers.location);
    const set = res.headers['set-cookie'] as unknown as string[];
    return {
      res,
      location,
      state: location.searchParams.get('state') as string,
      cookie: set.map((c) => c.split(';')[0]).join('; '),
    };
  }

  const callback = (query: Record<string, string>, cookie = '') =>
    anon()
      .get(`/api/auth/vk/callback?${new URLSearchParams(query).toString()}`)
      .set('Host', HOST)
      .set('Cookie', cookie);

  it('GET /api/auth/vk: 302 на id.vk.com с PKCE и куками шага', async () => {
    const { res, location, cookie } = await start();
    expect(res.status).toBe(302);
    expect(location.origin + location.pathname).toBe(
      'https://id.vk.com/authorize',
    );
    expect(location.searchParams.get('client_id')).toBe('111222');
    expect(location.searchParams.get('code_challenge_method')).toBe('s256');
    expect(cookie).toContain('oauth_state=');
    expect(cookie).toContain('vk_pkce=');
  });

  it('на чужом хосте — сперва переезд на хост колбэка', async () => {
    const res = await anon().get('/api/auth/vk');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe(`${WEB}/api/auth/vk?_oh=1`);
  });

  it('отказы колбэка ведут на экран ошибки, в сеть не ходят', async () => {
    const net = jest.spyOn(global, 'fetch');
    const { state, cookie } = await start();
    const attempts = [
      await callback({ error: 'access_denied' }, cookie),
      await callback({ state, device_id: 'd' }, cookie),
      await callback({ code: 'c', state, device_id: 'd' }),
      await callback({ code: 'c', state: 'Zm9yZ2Vk', device_id: 'd' }, cookie),
    ];
    for (const res of attempts) {
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe(`${WEB}/auth/error?reason=vk_failed`);
    }
    expect(net).not.toHaveBeenCalled();
  });

  it('успешный колбэк заводит аккаунт этой личности и ставит сессию', async () => {
    const net = jest.spyOn(global, 'fetch').mockImplementation((url) => {
      const body = String(url).endsWith('/user_info')
        ? { user: { first_name: 'Е2Е' } }
        : { access_token: 'vk-token', user_id: Number(VK_ID) };
      return Promise.resolve(new Response(JSON.stringify(body)));
    });
    const { state, cookie } = await start();
    const res = await callback({ code: 'good', state, device_id: 'd' }, cookie);
    expect(res.status).toBe(302);
    expect(res.headers.location).not.toContain('/auth/error');
    const set = res.headers['set-cookie'] as unknown as string[];
    expect(set.some((c) => c.startsWith('refresh_token='))).toBe(true);
    expect(net).toHaveBeenCalledTimes(2);
    const rows = await prisma.authProvider.findMany({
      where: { provider: 'vk', providerId: VK_ID },
    });
    expect(rows).toHaveLength(1);
  });

  it('провайдер выключен (env снят) — vk_disabled и на старте, и в колбэке', async () => {
    const appId = process.env.VK_APP_ID;
    process.env.VK_APP_ID = '';
    try {
      for (const res of [
        await anon().get('/api/auth/vk').set('Host', HOST),
        await callback({ code: 'c' }),
      ]) {
        expect(res.status).toBe(302);
        expect(res.headers.location).toBe(
          `${WEB}/auth/error?reason=vk_disabled`,
        );
      }
    } finally {
      process.env.VK_APP_ID = appId;
    }
  });
});
