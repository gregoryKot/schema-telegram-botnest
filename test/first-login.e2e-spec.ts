// e2e: вопрос «впервые здесь?» до создания аккаунта — путь MAX (билет входа на сайт) и охрана
// ручки. Путь VK целиком — auth-vk-oauth.e2e-spec.ts, логика ответов — oauth-callback.seam.spec.ts.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as crypto from 'crypto';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';

const MAX_ID = 779;

/** Подпись запуска MAX (алгоритм — src/auth/max-init-data.ts) с параметром ссылки. */
function maxInitData(startParam: string): string {
  const fields: Record<string, string> = {
    auth_date: String(Math.floor(Date.now() / 1000)),
    start_param: startParam,
    user: JSON.stringify({ id: MAX_ID, first_name: 'E2E' }),
  };
  const hmac = (key: crypto.BinaryLike, data: string) =>
    crypto.createHmac('sha256', key).update(data).digest();
  const keys = Object.keys(fields).sort();
  const secret = hmac('WebAppData', process.env.MAX_BOT_TOKEN as string);
  const signed = keys.map((k) => `${k}=${fields[k]}`).join('\n');
  const hash = hmac(secret, signed).toString('hex');
  const query = keys.map((k) => `${k}=${encodeURIComponent(fields[k])}`);
  return [...query, `hash=${hash}`].join('&');
}

describe('e2e: первый вход на сайт через MAX', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const rows = () =>
    prisma.authProvider.findMany({
      where: { provider: 'max', providerId: String(MAX_ID) },
    }) as Promise<{ userId: bigint }[]>;
  const cleanup = async () => {
    const ids = (await rows()).map((r) => r.userId);
    await prisma.authProvider.deleteMany({ where: { userId: { in: ids } } });
    await cleanupOwnershipFixtures(prisma, ids);
  };

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanup();
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  const exchange = (startParam: string) =>
    request(app.getHttpServer())
      .post('/api/auth/max/webapp')
      .set('x-requested-with', 'webapp')
      .send({ initData: maxInitData(startParam) });
  const answer = (value: string, cookie = '') =>
    request(app.getHttpServer())
      .post('/api/auth/first-login')
      .set('x-requested-with', 'webapp')
      .set('Cookie', cookie)
      .send({ answer: value });
  const pendingOf = (res: request.Response) =>
    (res.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.startsWith('first_login='),
    ) as string;

  it('ссылка входа на сайт: 409 с вопросом, «Telegram» аккаунт не создаёт', async () => {
    const res = await exchange('login_ABCD2345');
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ reason: 'first_login' });
    const cookie = pendingOf(res);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=None/i);

    const declined = await answer('telegram', cookie.split(';')[0]);
    expect(declined.status).toBe(200);
    expect(declined.body).toEqual({ next: null });
    expect(await rows()).toHaveLength(0);
    // Тот же вопрос второй раз не отвечает.
    expect((await answer('new', cookie.split(';')[0])).status).toBe(410);
    expect(await rows()).toHaveLength(0);
  });

  it('«впервые» создаёт аккаунт, дальше тот же человек входит без вопроса', async () => {
    const cookie = pendingOf(await exchange('login_ABCD2345')).split(';')[0];
    const done = await answer('new', cookie);
    expect(done.status).toBe(200);
    expect((done.body as { accessToken: string }).accessToken).toBeTruthy();
    expect(await rows()).toHaveLength(1);

    expect((await exchange('login_ABCD2345')).status).toBe(200);
    expect(await rows()).toHaveLength(1);
  });

  it('незнакомый ответ — 400', async () => {
    expect((await answer('maybe')).status).toBe(400);
  });
});

describe('e2e: обычный запуск из MAX', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];
  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
  });
  afterAll(async () => {
    const own = { provider: 'max', providerId: String(MAX_ID) };
    const found = (await prisma.authProvider.findMany({ where: own })) as {
      userId: bigint;
    }[];
    await prisma.authProvider.deleteMany({ where: own });
    await cleanupOwnershipFixtures(
      prisma,
      found.map((r) => r.userId),
    );
    await app.close();
  });

  it('без ссылки входа аккаунт создаётся сразу, как раньше', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/max/webapp')
      .set('x-requested-with', 'webapp')
      .send({ initData: maxInitData('tasks') });
    expect(res.status).toBe(200);
  });
});
