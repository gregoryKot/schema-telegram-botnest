// e2e SMOKE — auth.controller.ts: cookie/CSRF, refresh rotation + reuse
// (theft/race) detection, logout, 2FA gate — REAL AppModule/HTTP stack.
// telegram/webapp is throttled, so most cases seed a WebSession row directly.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as crypto from 'crypto';
import { generateSync } from 'otplib';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { SecurityLogService } from '../src/auth/security-log.service';
import { AuthService } from '../src/auth/auth.service';
import { EmailService } from '../src/auth/email.service';
import { signAccessToken } from './e2e-support/jwt';
import { emailLinkCode } from '../src/auth/email-link-code';

const hashToken = (raw: string): string =>
  crypto.createHash('sha256').update(raw).digest('hex');

const hmacHex = (key: crypto.BinaryLike, data: string): string =>
  crypto.createHmac('sha256', key).update(data).digest('hex');

// Reimplements verifyTelegramWebAppData's HMAC (this route skips 2FA, see BUG below).
function buildTelegramInitData(id: number, botToken: string): string {
  const params = new URLSearchParams();
  params.set('auth_date', String(Math.floor(Date.now() / 1000)));
  params.set('user', JSON.stringify({ id, first_name: 'E2E' }));
  const checkString = Array.from(params.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  const secretKey = crypto
    .createHmac('sha256', 'WebAppData')
    .update(botToken)
    .digest();
  params.set('hash', hmacHex(secretKey, checkString));
  return params.toString();
}

function extractSetCookie(
  res: request.Response,
  name: string,
): string | undefined {
  const raw = res.headers['set-cookie'] as unknown as string[] | undefined;
  return raw?.find((c) => c.startsWith(`${name}=`));
}

function extractCookieValue(
  res: request.Response,
  name: string,
): string | undefined {
  return extractSetCookie(res, name)
    ?.split(';')[0]
    .slice(name.length + 1);
}

describe('e2e smoke: auth-flows (cookie/CSRF/refresh/logout/2FA)', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];
  let securityLog: SecurityLogService;

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    securityLog = app.get(SecurityLogService);
  });

  afterAll(async () => {
    await app.close();
  });

  const botToken = () => process.env.BOT_TOKEN as string;

  const loginViaTelegramWebapp = (telegramId: number) =>
    request(app.getHttpServer())
      .post('/api/auth/telegram/webapp')
      .send({ initData: buildTelegramInitData(telegramId, botToken()) });

  // Seeds a WebSession row like AuthService.issueTokens would (skips the throttle).
  function seedSession(
    userId: bigint,
    rawToken: string,
    opts: Partial<{ family: string; revokedAt: Date | null }> = {},
  ) {
    return prisma.webSession.create({
      data: {
        id: crypto.randomUUID(),
        userId,
        tokenHash: hashToken(rawToken),
        family: opts.family ?? crypto.randomUUID(),
        expiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000),
        revokedAt: opts.revokedAt ?? null,
        ipAddress: '127.0.0.1',
        userAgent: 'jest',
      },
    });
  }

  function refresh(cookieValue?: string, csrf = true) {
    const req = request(app.getHttpServer()).post('/api/auth/refresh');
    if (cookieValue) req.set('Cookie', `refresh_token=${cookieValue}`);
    if (csrf) req.set('x-requested-with', 'XMLHttpRequest');
    return req;
  }

  // Общий хелпер вместо повтора .set('x-requested-with', ...) на каждом POST.
  const post = (url: string) =>
    request(app.getHttpServer())
      .post(url)
      .set('x-requested-with', 'XMLHttpRequest');

  const sessionFor = (rawToken: string): any =>
    prisma.webSession._rows.find(
      (r: any) => r.tokenHash === hashToken(rawToken),
    );

  describe('refresh via httpOnly cookie', () => {
    it('login sets refresh_token with httpOnly/secure/sameSite=strict/path=/api/auth', async () => {
      const res = await loginViaTelegramWebapp(910_001);
      expect(res.status).toBe(200);
      expect(res.body.accessToken).toEqual(expect.any(String));
      const cookie = extractSetCookie(res, 'refresh_token');
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/Secure/i);
      expect(cookie).toMatch(/SameSite=Strict/i);
      expect(cookie).toMatch(/Path=\/api\/auth/i);
    });

    it('rotates the cookie', async () => {
      expect((await refresh(undefined)).status).toBe(401); // no cookie at all
      const raw = 'seed-refresh-rotate';
      seedSession(910_101n, raw);
      const res = await refresh(raw);
      expect(res.status).toBe(200);
      expect(res.body.accessToken).toEqual(expect.any(String));
      const rotated = extractCookieValue(res, 'refresh_token');
      expect(rotated).toBeDefined();
      expect(rotated).not.toBe(raw);
    });

    // Разбор 2026-08-28 «постоянно выкидывает»: кражу от потерянного ответа
    // отличает НАСЛЕДНИК, а не время. Оба исхода — по отдельности, через
    // настоящий HTTP-стек с куками.
    it('наследником воспользовались → повтор старого токена палит всю family', async () => {
      const raw = 'seed-refresh-rotate-theft';
      seedSession(910_102n, raw);
      const rotated = extractCookieValue(await refresh(raw), 'refresh_token');
      // Легитимный клиент продолжил цепочку — наследник до него дошёл.
      const third = extractCookieValue(await refresh(rotated), 'refresh_token');

      expect((await refresh(raw)).status).toBe(401);
      expect((await refresh(third)).status).toBe(401); // family-wide
    });

    it('ответ ротации не доехал → старый токен впускает, а не выкидывает', async () => {
      const raw = 'seed-refresh-rotate-lost';
      seedSession(910_103n, raw);
      // Ротация прошла на сервере, но Set-Cookie не доехал до клиента.
      await refresh(raw);

      // Клиент возвращается с ПРЕЖНЕЙ кукой. Раньше здесь было 401 и отзыв
      // всех сессий человека разом.
      const recovered = await refresh(raw);
      expect(recovered.status).toBe(200);
      expect(recovered.body.accessToken).toEqual(expect.any(String));
      const reissued = extractCookieValue(recovered, 'refresh_token');
      expect(reissued).toBeDefined();
      expect(reissued).not.toBe(raw);
      // И выданная взамен кука сразу рабочая.
      expect((await refresh(reissued)).status).toBe(200);
    });
  });

  describe('logout', () => {
    it('clears the cookie and revokes the session in the DB', async () => {
      const raw = 'seed-refresh-logout';
      seedSession(910_201n, raw);
      const res = await post('/api/auth/logout').set(
        'Cookie',
        `refresh_token=${raw}`,
      );
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ ok: true });
      expect(extractSetCookie(res, 'refresh_token')).toMatch(/refresh_token=;/);
      expect(sessionFor(raw).revokedAt).not.toBeNull();
    });

    // Хвост S12 (аудит 2026-11): access-токен несёт sid (family цепочки), и
    // гвард сверяет его с WebSession на каждом запросе — после «Выйти» токен
    // мёртв сразу, а не через ≤15 минут. Соседняя сессия того же аккаунта жива.
    it('после logout access-токен этой сессии — 401 сразу; другая сессия жива', async () => {
      const a = await loginViaTelegramWebapp(910_202);
      const b = await loginViaTelegramWebapp(910_202);
      expect(a.status).toBe(200);
      const me = (token: string) =>
        request(app.getHttpServer())
          .get('/api/auth/me')
          .set('Authorization', `Bearer ${token}`);
      expect((await me(a.body.accessToken)).status).toBe(200);

      const rawA = extractCookieValue(a, 'refresh_token')!;
      const out = await post('/api/auth/logout').set(
        'Cookie',
        `refresh_token=${rawA}`,
      );
      expect(out.status).toBe(200);

      expect((await me(a.body.accessToken)).status).toBe(401);
      expect((await me(b.body.accessToken)).status).toBe(200);
    });
  });

  describe('CSRF protection (x-requested-with, or JSON content-type as fallback)', () => {
    it('blocks refresh/logout without a CSRF signal; JSON content-type alone satisfies it', async () => {
      const raw1 = 'seed-refresh-csrf-blocked';
      seedSession(910_301n, raw1);
      const spy = jest.spyOn(securityLog, 'log');
      const blocked = await refresh(raw1, /* csrf */ false);
      expect(blocked.status).toBe(401);
      expect(blocked.body.message).toMatch(/CSRF/i);
      expect(spy).toHaveBeenCalledWith(
        'csrf_blocked',
        expect.objectContaining({ endpoint: 'refresh' }),
      );
      spy.mockRestore();
      expect(sessionFor(raw1).revokedAt).toBeNull(); // never touched AuthService
      const raw2 = 'seed-refresh-csrf-json';
      seedSession(910_302n, raw2);
      // .send({}) sets Content-Type: application/json — satisfies CSRF alone.
      const jsonOk = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .set('Cookie', `refresh_token=${raw2}`)
        .send({});
      expect(jsonOk.status).toBe(200);
      const raw3 = 'seed-refresh-logout-csrf';
      seedSession(910_303n, raw3);
      const noCsrf = await request(app.getHttpServer())
        .post('/api/auth/logout')
        .set('Cookie', `refresh_token=${raw3}`);
      expect(noCsrf.status).toBe(401);
      expect(sessionFor(raw3).revokedAt).toBeNull();
    });
  });

  describe('2FA challenge path', () => {
    it('enabling TOTP gates login behind a challenge; wrong code rejected, right code issues tokens', async () => {
      // Сессия без похода в троттлёный telegram/webapp (шапка файла).
      await prisma.user.upsert({
        where: { id: 910_401n },
        update: {},
        create: { id: 910_401n, firstName: 'E2E' },
      });
      const accessToken = signAccessToken(
        910_401n,
        process.env.JWT_SECRET as string,
      );
      const auth = `Bearer ${accessToken}`;
      const setup = await post('/api/auth/2fa/setup').set(
        'Authorization',
        auth,
      );
      expect(setup.status).toBe(200);
      const secret = new URL(setup.body.otpauthUrl).searchParams.get(
        'secret',
      ) as string;
      // Анти-повтор гасит шаг каждого принятого кода — включения тоже, — так
      // что включение, вход и привязка берут три шага подряд: −1, 0, +1 (окно
      // ±1). Граница шага посреди теста сдвинула бы −1 за окно — стартуем не
      // ближе 5 с к ней.
      const toBoundary = 30_000 - (Date.now() % 30_000);
      if (toBoundary < 5_000)
        await new Promise((r) => setTimeout(r, toBoundary + 100));
      const stepCode = (delta: number) =>
        generateSync({
          secret,
          epoch: Math.floor(Date.now() / 1000) + delta * 30,
        });
      // Б2 аудита 11-29: включение 2FA — только с живой сессией браузера.
      await seedSession(910_401n, 'seed-2fa-enable');
      const enable = await post('/api/auth/2fa/enable')
        .set('Authorization', auth)
        .set('Cookie', 'refresh_token=seed-2fa-enable')
        .send({ code: stepCode(-1) });
      expect(enable.status).toBe(200);
      expect(enable.body.recoveryCodes).toHaveLength(10);
      // Вход на сайте (колбэк VK ID / Яндекс ID, auth-flow.service.ts) при
      // включённом TOTP отдаёт челлендж, а не сессию: OAuth в e2e не пройти,
      // челлендж выписывается тем же методом сервиса.
      const challengeToken = app
        .get(AuthService)
        .buildTotpChallengeToken(910_401n);
      const wrongCode = await post('/api/auth/2fa/challenge').send({
        challengeToken,
        code: '000000',
      });
      expect(wrongCode.status).toBe(401);
      const rightCode = await post('/api/auth/2fa/challenge').send({
        challengeToken,
        code: stepCode(0),
      });
      expect(rightCode.status).toBe(200);
      expect(rightCode.body.accessToken).toEqual(expect.any(String));

      // S12: с включённым TOTP пропуск в привязку нового способа входа
      // (кука link_token) — только с кодом в x-totp-code. Код этого шага уже
      // погашен анти-реплеем (challenge выше) — берём код следующего шага.
      const linkToken = () =>
        request(app.getHttpServer())
          .get('/api/auth/link-token')
          .set('Authorization', `Bearer ${rightCode.body.accessToken}`);
      const noCode = await linkToken();
      expect(noCode.status).toBe(403);
      expect(noCode.body.reason).toBe('totp_required');
      expect(extractSetCookie(noCode, 'link_token')).toBeUndefined();
      const withCode = await linkToken().set('x-totp-code', stepCode(1));
      expect(withCode.status).toBe(200);
      expect(extractSetCookie(withCode, 'link_token')).toBeDefined();
    }, 20_000);

    // FINDING: telegram/webapp skips signInOrLinkOrMerge/totp.isEnabled() —
    // 2FA-enabled user still gets a full session (out of scope here).
    it('BUG: telegram/webapp login bypasses the 2FA gate entirely for the same user', async () => {
      const bypass = await loginViaTelegramWebapp(910_401);
      expect(bypass.status).toBe(200);
      expect(bypass.body.accessToken).toEqual(expect.any(String));
      expect(bypass.body.totp).toBeUndefined();
    });
  });

  // Входа по ссылке на почту нет (решение владельца, ч. 10 ст. 8 149-ФЗ):
  // письмо — только привязка адреса к аккаунту, в который уже вошли. B-14
  // (аудит 2026-10): GET по ссылке только перенаправляет (сканер почты токен
  // не сожжёт), гасит POST email/consume со страницы сайта.
  describe('почта: входа нет, привязка — письмо → GET → POST consume', () => {
    const OWNER = 910_701n;
    const tokenRow = (raw: string): any =>
      prisma.emailToken._rows.find((r: any) => r.tokenHash === hashToken(raw));

    it('POST email/link (вход по почте) → 404, токена и письма нет', async () => {
      const before = prisma.emailToken._rows.length;
      const res = await post('/api/auth/email/link').send({
        email: 'e2e-squat@example.com',
      });
      expect(res.status).toBe(404);
      expect(prisma.emailToken._rows).toHaveLength(before);
    });

    it('токен входа, выписанный до выкладки, → 401: ни сессии, ни аккаунта', async () => {
      await prisma.emailToken.create({
        data: {
          id: crypto.randomUUID(),
          userId: null,
          tokenHash: hashToken('e2e-old-login'),
          email: 'e2e-old@example.com',
          purpose: 'login',
          expiresAt: new Date(Date.now() + 30 * 60_000),
        },
      });
      const users = prisma.user._rows.length;
      const res = await post('/api/auth/email/consume').send({
        token: 'e2e-old-login',
      });
      expect(res.status).toBe(401);
      expect(res.body.accessToken).toBeUndefined();
      expect(extractSetCookie(res, 'refresh_token')).toBeUndefined();
      expect(prisma.user._rows).toHaveLength(users);
      expect(tokenRow('e2e-old-login').usedAt ?? null).toBeNull();
    });

    it('привязка: письмо → GET → POST consume из своей сессии → почта в /me', async () => {
      await prisma.user.upsert({
        where: { id: OWNER },
        update: {},
        create: { id: OWNER, firstName: 'E2E' },
      });
      const bearer = `Bearer ${signAccessToken(OWNER, process.env.JWT_SECRET as string)}`;
      const letters = jest
        .spyOn(app.get(EmailService), 'sendLinkEmailLetter')
        .mockResolvedValue(undefined);
      const asked = await post('/api/auth/email/link-to-account')
        .set('Authorization', bearer)
        .send({ email: 'E2E-Link@Example.com' });
      expect(asked.status).toBe(200);
      const link = new URL(letters.mock.calls[0][1]);
      letters.mockRestore();
      expect(link.pathname).toBe('/api/auth/email/callback');
      expect([...link.searchParams.keys()]).toEqual(['token']);
      const raw = link.searchParams.get('token') as string;

      const opened = await request(app.getHttpServer())
        .get(`/api/auth/email/callback?token=${raw}`)
        .redirects(0);
      expect(opened.status).toBe(302);
      expect(opened.headers.location).toContain(
        `/auth/callback?email_token=${raw}`,
      );
      expect(extractSetCookie(opened, 'refresh_token')).toBeUndefined();
      expect(tokenRow(raw).usedAt ?? null).toBeNull();

      await seedSession(OWNER, 'e2e-link-refresh');
      const consume = () =>
        post('/api/auth/email/consume')
          .set('Cookie', 'refresh_token=e2e-link-refresh')
          .send({ token: raw });
      const done = await consume();
      expect(done.status).toBe(200);
      expect(done.body).toEqual({ linked: true });
      expect(extractSetCookie(done, 'refresh_token')).toBeUndefined();

      const me = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', bearer);
      expect(me.body.providers).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ provider: 'email' }),
        ]),
      );
      expect((await consume()).status).toBe(401);
    });

    it('POST consume без токена / с не-строкой → 400 (TokenBodyDto)', async () => {
      expect((await post('/api/auth/email/consume').send({})).status).toBe(400);
      expect(
        (await post('/api/auth/email/consume').send({ token: 123 })).status,
      ).toBe(400);
    });
  });

  // Решение владельца 2026-10-22 (#864): восстановление по запасной почте
  // убрано целиком. Ручек нет — 404, а не молчаливое «{ok:true}» без письма.
  describe('восстановление по запасной почте убрано', () => {
    it('recovery/request, recovery/confirm, recovery-email/* → 404', async () => {
      const server = app.getHttpServer();
      expect(
        (await post('/api/auth/recovery/request').send({ email: 'a@b.ru' }))
          .status,
      ).toBe(404);
      expect(
        (await post('/api/auth/recovery/confirm').send({ token: 'x' })).status,
      ).toBe(404);
      expect(
        (await post('/api/auth/recovery-email/start').send({ email: 'a@b.ru' }))
          .status,
      ).toBe(404);
      expect(
        (await request(server).get('/api/auth/recovery-email/verify?token=x'))
          .status,
      ).toBe(404);
    });
  });

  // Рубильник VK и Яндекса (2026-11): в e2e-окружении VK_* и YANDEX_* не
  // заданы — ровно состояние «провайдер выключен». Раньше старт падал 500 на
  // getOrThrow; теперь — 302 на экран ошибки входа с понятной причиной.
  describe('старт OAuth без конфигурации провайдера', () => {
    it.each(['vk', 'yandex'])(
      'GET /api/auth/%s → 302 на /auth/error?reason=<id>_disabled, без куки state',
      async (provider) => {
        const res = await request(app.getHttpServer())
          .get(`/api/auth/${provider}`)
          .set('Host', 'schemehappens.ru');
        expect(res.status).toBe(302);
        expect(res.headers.location).toBe(
          `https://schemehappens.ru/auth/error?reason=${provider}_disabled`,
        );
        expect(extractSetCookie(res, 'oauth_state')).toBeFalsy();
      },
    );
  });

  // Вход через Яндекс ID (2026-11). Настоящий обмен кода здесь не пройти
  // (площадка внешняя) — он на записанных ответах в src/auth/providers и
  // src/auth/oauth-callback.seam.spec.ts. Через HTTP проверяется то, чего
  // юнит не видит: маршруты примонтированы, DTO запроса и глобальный
  // ValidationPipe не отвечают 400 на то, что присылает площадка, а колбэк
  // выключенного провайдера (env не задан) — экран yandex_disabled, а не JSON и не 500.
  describe('вход через Яндекс ID', () => {
    const SCREEN = 'https://schemehappens.ru/auth/error?reason=yandex_disabled';
    const get = (url: string) =>
      request(app.getHttpServer()).get(url).set('Host', 'schemehappens.ru');

    it('старт с билетом входа из приложения — тот же рубильник, без куки state', async () => {
      const res = await get('/api/auth/yandex?ticket=K7M2QX94');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe(
        'https://schemehappens.ru/auth/error?reason=yandex_disabled',
      );
      expect(extractSetCookie(res, 'oauth_state')).toBeFalsy();
    });

    it('колбэк той же формы, что присылает Яндекс (state, code, cid), — 302 на экран ошибки, не 400', async () => {
      const res = await get(
        `/api/auth/yandex/callback?state=a.b-c_d.e&code=abcdefgh12345678&cid=${'c'.repeat(26)}`,
      );
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe(SCREEN);
      expect(extractSetCookie(res, 'refresh_token')).toBeFalsy();
    });

    it('колбэк с отказом площадки и без параметров вовсе — тот же экран', async () => {
      const denied = await get(
        '/api/auth/yandex/callback?error=access_denied&error_description=User%20denied%20access&state=a.b.c',
      );
      expect(denied.status).toBe(302);
      expect(denied.headers.location).toBe(SCREEN);

      const empty = await get('/api/auth/yandex/callback');
      expect(empty.status).toBe(302);
      expect(empty.headers.location).toBe(SCREEN);
    });

    it('незнакомый параметр срезается; повторённый code — 400 от DTO, до обмена не доходит', async () => {
      const extra = await get(
        '/api/auth/yandex/callback?state=s&code=c&scope=login:email&new_param=1',
      );
      expect(extra.status).toBe(302);
      expect(extra.headers.location).toBe(SCREEN);

      const repeated = await get(
        '/api/auth/yandex/callback?state=s&code=a&code=b',
      );
      expect(repeated.status).toBe(400);
    });

    it('билет входа под Яндекс выписывается (подтверждение — в браузере)', async () => {
      const res = await post('/api/auth/ticket/start').send({
        intent: 'login',
        provider: 'yandex',
      });
      expect(res.status).toBe(200);
      expect(res.body.userCode).toHaveLength(8);
    });
  });

  // Вход через Google убран (2026-11, запрос РКН №08-1063539): ручек нет.
  describe('входа через Google нет', () => {
    it.each([
      ['get', '/api/auth/google'],
      ['get', '/api/auth/google/callback?code=x&state=y'],
      ['get', '/api/auth/google/one-tap/nonce'],
      ['post', '/api/auth/google/one-tap'],
    ] as const)('%s %s → 404', async (method, path) => {
      const res = await request(app.getHttpServer())
        [method](path)
        .set('Host', 'schemehappens.ru');
      expect(res.status).toBe(404);
    });
  });

  // Вход через Telegram на сайте убран (2026-11, тот же запрос РКН): ни
  // виджета, ни редиректа на oauth.telegram.org, ни привязки по его подписи.
  // Внутри Telegram вход по initData (telegram/webapp) работает — тесты выше.
  describe('входа через Telegram на сайте нет', () => {
    it.each([
      ['post', '/api/auth/telegram/widget'],
      ['get', '/api/auth/telegram/redirect'],
      ['post', '/api/auth/link/telegram'],
    ] as const)('%s %s → 404', async (method, path) => {
      const res = await request(app.getHttpServer())
        [method](path)
        .set('Host', 'schemehappens.ru')
        .set('x-requested-with', 'XMLHttpRequest');
      expect(res.status).toBe(404);
    });
  });

  // Привязка почты кодом из письма — путь для приложения внутри Telegram/MAX,
  // где ссылка из письма открывается в другом браузере (email-link-code.ts).
  describe('email/link-code: ownership', () => {
    const OWNER = 910_601n;
    const OTHER = 910_602n;
    const RAW = 'e2e-link-code-token';
    const bearer = (id: bigint) =>
      `Bearer ${signAccessToken(id, process.env.JWT_SECRET as string)}`;
    const confirm = (code: string, auth?: string) => {
      const req = request(app.getHttpServer())
        .post('/api/auth/email/link-code')
        .set('x-requested-with', 'XMLHttpRequest');
      return (auth ? req.set('Authorization', auth) : req).send({ code });
    };
    const linked = () =>
      prisma.authProvider._rows.filter(
        (r: any) =>
          r.provider === 'email' && r.providerId === 'e2e-code@example.com',
      );

    it('без входа → 401; чужая сессия с верным кодом → 400; своя → привязано', async () => {
      for (const id of [OWNER, OTHER]) {
        await prisma.user.upsert({
          where: { id },
          update: {},
          create: { id, firstName: 'E2E' },
        });
      }
      await prisma.emailToken.create({
        data: {
          id: crypto.randomUUID(),
          userId: OWNER,
          tokenHash: hashToken(RAW),
          email: 'e2e-code@example.com',
          purpose: 'link_email_auth',
          expiresAt: new Date(Date.now() + 30 * 60_000),
        },
      });
      const code = emailLinkCode(hashToken(RAW));

      expect((await confirm(code)).status).toBe(401);
      expect((await confirm(code, bearer(OTHER))).status).toBe(400);
      expect(linked()).toHaveLength(0);

      const ok = await confirm(code, bearer(OWNER));
      expect(ok.status).toBe(200);
      expect(ok.body).toEqual({ linked: true });
      // Сессию привязка не выдаёт — человек уже вошёл.
      expect(extractSetCookie(ok, 'refresh_token')).toBeUndefined();
      expect(linked().map((r: any) => r.userId)).toEqual([OWNER]);

      expect((await confirm(code, bearer(OWNER))).status).toBe(400);
    });
  });

  // Экран /account/merge берёт имя и сводку здесь, а не из query редиректа.
  describe('merge/preview: ownership', () => {
    const TARGET = 910_701n;
    const SOURCE = 910_702n;
    const OTHER = 910_703n;
    const bearer = (id: bigint) =>
      `Bearer ${signAccessToken(id, process.env.JWT_SECRET as string)}`;

    it('свой токен → провайдер, имя и сводка; чужой → 403; без входа → 401', async () => {
      for (const id of [TARGET, SOURCE, OTHER])
        await prisma.user.create({ data: { id, firstName: 'E2E' } });
      await prisma.authProvider.create({
        data: {
          userId: SOURCE,
          provider: 'google',
          providerId: 'g-e2e-merge',
          displayName: 'Другой',
        },
      });
      const token = app
        .get(AuthService)
        .buildMergeToken(TARGET, SOURCE, 'google', 'g-e2e-merge');

      const own = await post('/api/auth/merge/preview')
        .set('Authorization', bearer(TARGET))
        .send({ token });
      expect(own.status).toBe(200);
      expect(own.body).toMatchObject({
        provider: 'google',
        otherDisplay: 'Другой',
        twoFactorLost: false,
      });
      expect(typeof own.body.summary).toBe('object');

      const foreign = await post('/api/auth/merge/preview')
        .set('Authorization', bearer(OTHER))
        .send({ token });
      expect(foreign.status).toBe(403);
      expect(foreign.body).not.toHaveProperty('otherDisplay');

      const anon = await post('/api/auth/merge/preview').send({ token });
      expect(anon.status).toBe(401);
    });
  });

  describe('malformed bodies → 400, not 500', () => {
    it('POST /api/auth/merge with an empty body → 400', async () => {
      expect((await post('/api/auth/merge').send({})).status).toBe(400);
    });

    it('2fa/enable: missing code → 400, numeric code → 400 (TwoFaCodeDto, not 500)', async () => {
      const login = await loginViaTelegramWebapp(910_501);
      const auth = `Bearer ${login.body.accessToken}`;
      const enable = () =>
        post('/api/auth/2fa/enable').set('Authorization', auth);
      expect((await enable().send({})).status).toBe(400);
      const setup = await post('/api/auth/2fa/setup').set(
        'Authorization',
        auth,
      );
      expect(setup.status).toBe(200);
      // Regression: numeric `code` sailed past `if (!code)`, crashed
      // confirmSetup()'s `code.trim()` as 500 — DTO now rejects it as 400.
      expect((await enable().send({ code: 123456 })).status).toBe(400);
    });
  });
});
