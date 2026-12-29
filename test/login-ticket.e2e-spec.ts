// e2e SMOKE — билет входа (RFC 8628): вход в контейнер без сессии и привязка
// аккаунта мессенджера к уже существующему
// через РЕАЛЬНЫЙ AppModule/HTTP-стек. Правило проекта: новый контроллер
// приезжает со смоуком на ownership.
//
// Что проверяется и почему юнит-тестами не закрывается:
//   1. четыре маршрута реально примонтированы (юнит-тест контроллера не ловит
//      «роут не зарегистрирован») и работают в связке;
//   2. ownership: код, выданный пользователю А, невозможно ни подсмотреть, ни
//      подтвердить, ни опросить чужим — а это и есть цена ошибки здесь, потому
//      что подтверждение отдаёт ВСЕ данные одного аккаунта другому;
//   3. подтверждать может только залогиненный: без токена approve обязан
//      отвечать 401, иначе достаточно угадать короткий код.
//
// Про подтверждение ЧУЖИМ аккаунтом. Оно запускает merge, а тот написан на
// сыром SQL ($executeRaw), которого fake-prisma не эмулирует. Поэтому блок
// «перенос между разными аккаунтами» гоняется ТОЛЬКО на живом Postgres
// (E2E_REAL_DB=1, джоба `migrations`) — на фейке он честно помечен skipped,
// а не тихо отсутствует. Остальное работает в обоих режимах.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';
import { LoginTicketService } from '../src/auth/login-ticket/login-ticket.service';
import { TicketLinkService } from '../src/auth/login-ticket/ticket-link.service';
import { BotService } from '../src/bot/bot.service';

// Перенос данных проверяется только там, где merge реально исполняется.
const REAL_DB = process.env.E2E_REAL_DB === '1';
const describeOnRealDb = REAL_DB ? describe : describe.skip;

describe('e2e smoke: билет входа и привязка аккаунта из мессенджера', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const USER_A = 700_000_000_000_001n; // «аккаунт в мессенджере», источник
  const USER_B = 700_000_000_000_002n; // посторонний
  const USER_C = 700_000_000_000_003n; // хозяин целевого аккаунта

  let tokenA = '';
  let tokenB = '';
  let tokenC = '';
  const secret = () => process.env.JWT_SECRET as string;

  // Адрес пишется литералом прямо у `.post(` — трипваер покрытия маршрутов
  // (src/security/e2e-route-coverage.invariants.spec.ts) ищет вызовы грепом
  // по исходникам e2e и собранный из кусков путь не увидит.
  const srv = () => request(app.getHttpServer());
  const call = (req: request.Test, token?: string) =>
    (token ? req.set('Authorization', `Bearer ${token}`) : req).set(
      'x-requested-with',
      'webapp',
    );

  const ALL_USER_IDS = [USER_A, USER_B, USER_C];

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    // upsert, а не push в _rows: на живом Postgres строка User обязана
    // существовать — у LoginTicket на неё внешний ключ.
    await cleanupOwnershipFixtures(prisma, ALL_USER_IDS);
    for (const id of ALL_USER_IDS) {
      await prisma.user.upsert({
        where: { id },
        update: {},
        create: { id, firstName: 'E2E' },
      });
    }
    // Способы входа (site-login.ts): A открыт в MAX, B входит VK ID, у C —
    // Telegram и почта: ни личность из Telegram, ни почта (решение владельца,
    // ч. 10 ст. 8 149-ФЗ) вход в браузер не одобряют.
    for (const [userId, provider] of [
      [USER_A, 'max'],
      [USER_B, 'vk'],
      [USER_C, 'telegram'],
      [USER_C, 'email'],
    ] as const) {
      await prisma.authProvider.create({
        data: { userId, provider, providerId: `e2e-lt-${provider}-${userId}` },
      });
    }
    tokenA = signAccessToken(USER_A, secret());
    tokenB = signAccessToken(USER_B, secret());
    tokenC = signAccessToken(USER_C, secret());
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL_USER_IDS);
    await app.close();
  });

  async function startFor(token: string) {
    const res = await call(srv().post('/api/auth/ticket/start'), token).send({
      intent: 'link',
      provider: 'max',
    });
    expect(res.status).toBe(200);
    return res.body as { deviceCode: string; userCode: string };
  }

  it('start отдаёт два разных кода и не кладёт их в базу открытым текстом', async () => {
    const { deviceCode, userCode } = await startFor(tokenA);

    expect(deviceCode).toHaveLength(64);
    expect(userCode).toHaveLength(8);
    // findMany, а не приватные _rows фейка: тот же тест обязан работать и на
    // живом Postgres (E2E_REAL_DB=1), где никаких _rows нет.
    const rows = await prisma.loginTicket.findMany({});
    const dump = JSON.stringify(rows, (_k, v) =>
      typeof v === 'bigint' ? String(v) : (v as unknown),
    );
    expect(dump).not.toContain(deviceCode);
    expect(dump).not.toContain(userCode);
  });

  it('без токена подтвердить нельзя — иначе хватило бы угадать код', async () => {
    const { userCode } = await startFor(tokenA);

    const res = await call(srv().post('/api/auth/ticket/approve')).send({
      code: userCode,
    });
    expect(res.status).toBe(401);
  });

  it('handoff: сессия из MAX уходит в браузер одним опросом, повтор — expired', async () => {
    const noAuth = await call(srv().post('/api/auth/ticket/handoff')).send({});
    expect(noAuth.status).toBe(401);

    const issued = await call(
      srv().post('/api/auth/ticket/handoff'),
      tokenA,
    ).send({ hostId: 'max' });
    expect(issued.status).toBe(200);
    expect(issued.body.deviceCode).toHaveLength(64);
    expect(issued.body.expiresIn).toBe(120);
    expect(issued.body).not.toHaveProperty('userCode');

    const poll = () =>
      call(srv().post('/api/auth/ticket/poll')).send({
        deviceCode: issued.body.deviceCode,
      });
    const first = await poll();
    expect(first.status).toBe(200);
    expect(first.body.status).toBe('linked');
    expect(typeof first.body.accessToken).toBe('string');

    expect((await poll()).body.status).toBe('expired');
  });

  // Запрос Роскомнадзора 2026-11: вход на сайт через Telegram убран, а
  // передача сессии из Telegram во внешний браузер — тот же вход.
  it('handoff из Telegram закрыт: ни по hostId, ни аккаунту без входа из MAX', async () => {
    const named = await call(
      srv().post('/api/auth/ticket/handoff'),
      tokenC,
    ).send({ hostId: 'telegram' });
    expect(named.status).toBe(400);

    const lied = await call(
      srv().post('/api/auth/ticket/handoff'),
      tokenC,
    ).send({ hostId: 'max' });
    expect(lied.status).toBe(403);
    expect(lied.body).not.toHaveProperty('deviceCode');
  });

  it('чужой код не подсматривается: preview на выдуманный код — отказ', async () => {
    const res = await call(srv().post('/api/auth/ticket/preview'), tokenB).send(
      {
        code: 'ZZZZ9999',
      },
    );
    expect(res.status).toBe(400);
  });

  it('мусорный код не доходит до базы — DTO отсекает по форме', async () => {
    const res = await call(srv().post('/api/auth/ticket/preview'), tokenB).send(
      {
        code: 'нет',
      },
    );
    expect(res.status).toBe(400);
  });

  it('опрос чужим (коротким) кодом сессии не выдаёт', async () => {
    const { userCode } = await startFor(tokenA);

    // Длина не та — DTO отсекает раньше базы, но проверяем именно результат:
    // сессии по короткому коду не бывает ни при каком раскладе.
    const res = await call(srv().post('/api/auth/ticket/poll')).send({
      deviceCode: userCode.repeat(8),
    });
    expect(res.body.accessToken).toBeUndefined();
  });

  it('посторонний видит по коду, ЧТО подтверждает, — иначе флоу открыт для уговоров', async () => {
    const { userCode } = await startFor(tokenA);

    const preview = await call(
      srv().post('/api/auth/ticket/preview'),
      tokenC,
    ).send({
      code: userCode,
    });
    expect(preview.status).toBe(200);
    expect(preview.body.sameAccount).toBe(false);
    expect(preview.body).toHaveProperty('summary');
  });

  it('связка целиком: начал → подтвердил → забрал сессию, и ровно один раз', async () => {
    const { deviceCode, userCode } = await startFor(tokenA);

    const pending = await call(srv().post('/api/auth/ticket/poll')).send({
      deviceCode,
    });
    expect(pending.body).toEqual({ status: 'pending' });

    // Step-up (S12) у аккаунта без TOTP не спрашивает ничего — пропуск.
    const approve = await call(
      srv().post('/api/auth/ticket/approve'),
      tokenA,
    ).send({ code: userCode });
    expect(approve.status).toBe(200);
    expect(approve.body).toEqual({ merged: false });

    const linked = await call(srv().post('/api/auth/ticket/poll')).send({
      deviceCode,
    });
    expect(linked.status).toBe(200);
    expect(linked.body.status).toBe('linked');
    expect(linked.body.accessToken).toBeTruthy();

    // Повторный опрос по тому же коду второй сессии не даёт.
    const again = await call(srv().post('/api/auth/ticket/poll')).send({
      deviceCode,
    });
    expect(again.body).toEqual({ status: 'expired' });
  });

  // ─── Вход в контейнер без сессии ──────────────────────────────────────────
  //
  // Ради этого механизм и обобщён. Установленное приложение живёт в отдельной
  // банке кук: вход, случившийся во внешнем браузере, ему не виден, и до
  // билета войти с ярлыка было нельзя вовсе (разбор 2026-08-28).
  describe('билет входа (intent: login)', () => {
    // Троттлинг `start` — 5 запросов в минуту, и это защита от перебора, а не
    // помеха тесту: по HTTP дёргаем его ровно там, где проверяется САМ роут, а
    // билеты для проверки опроса выписываем сервисом.
    const issue = () =>
      app.get(LoginTicketService).start({
        intent: 'login',
        provider: 'vk',
        requesterUserId: null,
        hostId: 'web',
        deviceLabel: 'iPhone · Safari',
      });

    it('роут выписывает билет БЕЗ авторизации — у просящего сессии ещё нет', async () => {
      const res = await call(srv().post('/api/auth/ticket/start')).send({
        intent: 'login',
        provider: 'vk',
      });
      expect(res.status).toBe(200);
      expect(res.body.deviceCode).toHaveLength(64);
      expect(res.body.userCode).toHaveLength(8);
    });

    // Через Telegram на сайт не входят; по почте — тоже (решение владельца,
    // ч. 10 ст. 8 149-ФЗ).
    it.each(['telegram', 'email'])(
      'билет входа под %s не выписывается — 400',
      async (provider) => {
        const res = await call(srv().post('/api/auth/ticket/start')).send({
          intent: 'login',
          provider,
        });
        expect(res.status).toBe(400);
        expect(res.body).not.toHaveProperty('deviceCode');
      },
    );

    it('аккаунт с Telegram и почтой (без VK ID, Яндекс ID, MAX) вход в браузер не одобряет', async () => {
      const { deviceCode, userCode } = await issue();
      const approved = await call(
        srv().post('/api/auth/ticket/confirm-login'),
        tokenC,
      ).send({ code: userCode });
      expect(approved.status).toBe(200);
      expect(approved.body.ok).toBe(false);

      const polled = await call(srv().post('/api/auth/ticket/poll')).send({
        deviceCode,
      });
      expect(polled.body.status).toBe('pending');
      expect(polled.body.accessToken).toBeUndefined();
    });

    // Вход на сайт через MAX (2026-11): OAuth для сайтов у MAX нет — вкладка
    // выписывает билет под MAX, человек подтверждает его в мини-приложении
    // сессией MAX (/auth/confirm → confirm-login), вкладка забирает сессию.
    it('MAX: выписал сайт → подтвердили сессией MAX → сессию получила вкладка', async () => {
      const start = await call(srv().post('/api/auth/ticket/start')).send({
        intent: 'login',
        provider: 'max',
      });
      expect(start.status).toBe(200);
      const { deviceCode, userCode } = start.body as {
        deviceCode: string;
        userCode: string;
      };

      const approved = await call(
        srv().post('/api/auth/ticket/confirm-login'),
        tokenA,
      ).send({ code: userCode });
      expect(approved.body.ok).toBe(true);

      const linked = await call(srv().post('/api/auth/ticket/poll')).send({
        deviceCode,
      });
      expect(linked.body.status).toBe('linked');
      expect(linked.body.accessToken).toBeTruthy();
      expect(String(linked.headers['set-cookie'])).toContain('refresh_token=');
    });

    it('привязка без авторизации отбивается — привязывать не к чему', async () => {
      const res = await call(srv().post('/api/auth/ticket/start')).send({
        intent: 'link',
        provider: 'max',
      });
      expect(res.status).toBe(401);
    });

    it('связка целиком: выписал контейнер → подтвердили в браузере → сессию получил КОНТЕЙНЕР', async () => {
      const { deviceCode, userCode } = await issue();

      // Подтверждает экран сверки (confirm-login) сессией вошедшего.
      await app.get(LoginTicketService).approveLogin(userCode, USER_A);

      const res = await call(srv().post('/api/auth/ticket/poll')).send({
        deviceCode,
      });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('linked');
      expect(res.body.accessToken).toBeTruthy();
      // Кука ложится ИМЕННО в этот контейнер — иначе весь механизм бессмыслен.
      expect(String(res.headers['set-cookie'])).toContain('refresh_token=');

      // Билет одноразовый: повторный опрос второй сессии не даёт.
      const again = await call(srv().post('/api/auth/ticket/poll')).send({
        deviceCode,
      });
      expect(again.body.status).toBe('expired');
      expect(again.body.accessToken).toBeUndefined();
    });

    it('чужой длинный секрет сессии не даёт', async () => {
      const { userCode } = await issue();
      await app.get(LoginTicketService).approveLogin(userCode, USER_A);

      const res = await call(srv().post('/api/auth/ticket/poll')).send({
        deviceCode: 'f'.repeat(64),
      });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('expired');
      expect(res.body.accessToken).toBeUndefined();
    });

    it('отказ «это не я» отличим от истечения — экран обязан сказать разное', async () => {
      const { deviceCode, userCode } = await issue();
      await app.get(LoginTicketService).deny(userCode);

      const res = await call(srv().post('/api/auth/ticket/poll')).send({
        deviceCode,
      });
      expect(res.body.status).toBe('denied');
      expect(res.body.accessToken).toBeUndefined();
    });

    it('билетом входа привязку не подтвердить — намерения не подменяются', async () => {
      const { userCode } = await issue();
      const res = await call(
        srv().post('/api/auth/ticket/approve'),
        tokenC,
      ).send({ code: userCode });
      expect(res.status).toBe(400);
    });

    // Фикс device-code phishing (разбор 2026-08-31). Раньше вход по билету на
    // путях OAuth/письма сервер одобрял молча, за того, кто прошёл вход, — а
    // код мог подставить кто угодно. Теперь одобрить вход в браузере можно
    // ТОЛЬКО этим авторизованным действием, и хозяином становится тот, кто
    // жмёт кнопку.
    // Вход в приложении через открытый кабинет: код вводят в «Аккаунте».
    describe('через открытый кабинет', () => {
      // Сервисом, не роутом: `start` у анонима — 5 в минуту на весь спек.
      const issueCabinet = () =>
        app.get(LoginTicketService).start({
          intent: 'login',
          provider: 'cabinet',
          requesterUserId: null,
          hostId: 'web',
          deviceLabel: 'iPhone',
        });
      const poll = (deviceCode: string) =>
        call(srv().post('/api/auth/ticket/poll')).send({ deviceCode });

      it('впускает в ТОТ ЖЕ аккаунт и ровно один раз; чужая сессия занятый код не перехватит', async () => {
        const { deviceCode, userCode } = await issueCabinet();
        const service = app.get(LoginTicketService);
        expect(await service.approveLoginIfPossible(userCode, USER_B)).toBe(
          true,
        );
        expect(await service.approveLoginIfPossible(userCode, USER_A)).toBe(
          false,
        );

        const linked = await poll(deviceCode);
        expect(linked.body.status).toBe('linked');
        const payload = JSON.parse(
          Buffer.from(
            (linked.body.accessToken as string).split('.')[1],
            'base64url',
          ).toString(),
        ) as { sub: string };
        expect(payload.sub).toBe(String(USER_B));

        expect((await poll(deviceCode)).body.status).toBe('expired');
        expect(await service.approveLoginIfPossible(userCode, USER_A)).toBe(
          false,
        );
      });

      it('просроченный код не подтверждается, приложение видит «истёк»', async () => {
        const { deviceCode, userCode } = await issueCabinet();
        const service = app.get(LoginTicketService);
        await prisma.loginTicket.updateMany({
          where: { userCodeHash: service.hash(userCode) },
          data: { expiresAt: new Date(Date.now() - 1000) },
        });
        expect(await service.approveLoginIfPossible(userCode, USER_B)).toBe(
          false,
        );
        expect((await poll(deviceCode)).body.status).toBe('expired');
      });
    });

    it('подтвердить вход в браузере без сессии нельзя — иначе хватило бы кода', async () => {
      const { userCode } = await issue();
      const res = await call(srv().post('/api/auth/ticket/confirm-login')).send(
        { code: userCode },
      );
      expect(res.status).toBe(401);
    });

    it('confirm-login одобряет билет подтвердившим, и контейнер забирает ЕГО сессию', async () => {
      const { deviceCode, userCode } = await issue();

      const approved = await call(
        srv().post('/api/auth/ticket/confirm-login'),
        tokenB,
      ).send({ code: userCode });
      expect(approved.status).toBe(200);
      expect(approved.body.ok).toBe(true);

      const linked = await call(srv().post('/api/auth/ticket/poll')).send({
        deviceCode,
      });
      expect(linked.body.status).toBe('linked');
      expect(linked.body.accessToken).toBeTruthy();
    });

    // S9: экран /auth/confirm показывает устройство и время просьбы о входе.
    it('login-preview: живой билет входа → устройство и время; прочее → 404', async () => {
      const noAuth = await call(
        srv().post('/api/auth/ticket/login-preview'),
      ).send({ code: 'ABCD2345' });
      expect(noAuth.status).toBe(401);

      const { userCode } = await issue();
      const ok = await call(
        srv().post('/api/auth/ticket/login-preview'),
        tokenB,
      ).send({ code: userCode });
      expect(ok.status).toBe(200);
      expect(ok.body.deviceLabel).toBe('iPhone · Safari');
      expect(Number.isNaN(Date.parse(ok.body.createdAt))).toBe(false);
      expect(Object.keys(ok.body).sort()).toEqual(['createdAt', 'deviceLabel']);

      const unknown = await call(
        srv().post('/api/auth/ticket/login-preview'),
        tokenB,
      ).send({ code: 'ZZZZ2345' });
      expect(unknown.status).toBe(404);

      // Привязку (intent link) этот экран не описывает — у неё свой preview.
      // Сервисом, не роутом: `start` по Bearer A уже у лимита 5/мин.
      const link = await app.get(LoginTicketService).start({
        intent: 'link',
        provider: 'max',
        requesterUserId: USER_A,
        hostId: 'web',
        deviceLabel: 'Android · Chrome',
      });
      const notLogin = await call(
        srv().post('/api/auth/ticket/login-preview'),
        tokenB,
      ).send({ code: link.userCode });
      expect(notLogin.status).toBe(404);
    });

    it('deny-login («это не я») требует сессии и гасит билет', async () => {
      const noAuth = await call(srv().post('/api/auth/ticket/deny-login')).send(
        { code: 'ABCD2345' },
      );
      expect(noAuth.status).toBe(401);

      const { deviceCode, userCode } = await issue();
      const denied = await call(
        srv().post('/api/auth/ticket/deny-login'),
        tokenB,
      ).send({ code: userCode });
      expect(denied.status).toBe(200);

      const polled = await call(srv().post('/api/auth/ticket/poll')).send({
        deviceCode,
      });
      expect(polled.body.status).toBe('denied');
    });
  });
});

// ── Перенос между РАЗНЫМИ аккаунтами (только живой Postgres) ────────────────
describeOnRealDb('перенос данных при подтверждении чужим аккаунтом', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  // Свои идентификаторы: спек выше гоняется в том же процессе и чистит свои.
  const FROM = 700_000_000_000_011n; // аккаунт мессенджера, отдаёт данные
  const TO = 700_000_000_000_012n; // аккаунт с сайта, принимает
  const ALL = [FROM, TO];
  const secret = () => process.env.JWT_SECRET as string;

  const srv = () => request(app.getHttpServer());
  const call = (req: request.Test, token?: string) =>
    (token ? req.set('Authorization', `Bearer ${token}`) : req).set(
      'x-requested-with',
      'webapp',
    );

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL);
    for (const id of ALL) {
      await prisma.user.upsert({
        where: { id },
        update: {},
        create: { id, firstName: 'E2E' },
      });
    }
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });

  it('данные уезжают к подтвердившему, исходный аккаунт исчезает, сессия — на нового хозяина', async () => {
    // В аккаунте мессенджера есть что переносить.
    await prisma.rating.create({
      data: { userId: FROM, date: '2026-08-01', needId: 'safety', value: 7 },
    });
    // И запись о самом мессенджере — её привязка обязана переехать тоже,
    // иначе следующий вход из MAX заведёт третий аккаунт заново.
    await prisma.authProvider.create({
      data: { userId: FROM, provider: 'max', providerId: 'e2e-max-777' },
    });
    // «Мои схемы» и настройка времени напоминаний — то, что слияние молча
    // теряло до 2026-08-29: человек сливал аккаунты ради синхронизации и
    // терял ровно то, ради чего сливал.
    await prisma.user.update({
      where: { id: FROM },
      data: { mySchemaIds: ['abandonment'], notifyLocalHour: 8 },
    });

    const started = await call(
      srv().post('/api/auth/ticket/start'),
      signAccessToken(FROM, secret()),
    ).send({ intent: 'link', provider: 'max' });
    expect(started.status).toBe(200);
    const { deviceCode, userCode } = started.body as {
      deviceCode: string;
      userCode: string;
    };

    // Экран подтверждения показывает, что именно переедет.
    const preview = await call(
      srv().post('/api/auth/ticket/preview'),
      signAccessToken(TO, secret()),
    ).send({ code: userCode });
    expect(preview.status).toBe(200);
    expect(preview.body.sameAccount).toBe(false);
    expect(preview.body.summary.Rating).toBe(1);

    const approve = await call(
      srv().post('/api/auth/ticket/approve'),
      signAccessToken(TO, secret()),
    ).send({ code: userCode });
    expect(approve.status).toBe(200);
    expect(approve.body).toEqual({ merged: true });

    // Оценка переехала, исходный аккаунт удалён.
    const moved = await prisma.rating.findMany({ where: { userId: TO } });
    expect(moved).toHaveLength(1);
    expect(await prisma.rating.findMany({ where: { userId: FROM } })).toEqual(
      [],
    );
    expect(await prisma.user.findUnique({ where: { id: FROM } })).toBeNull();

    // Скаляры доехали вместе с таблицами — через настоящий SQL, а не только
    // в юнит-тесте применителя.
    // «Мои схемы» в колонке — шифротекст (FIELD_POLICY.User), поэтому
    // список читается тем же путём, что и продукт, а не сырой строкой.
    const merged = await app.get(BotService).getUserSettings(TO);
    expect(merged?.mySchemaIds).toEqual(['abandonment']);
    expect(merged?.notifyLocalHour).toBe(8);

    // Провайдер мессенджера теперь принадлежит принявшему аккаунту.
    const provider = await prisma.authProvider.findFirst({
      where: { provider: 'max', providerId: 'e2e-max-777' },
    });
    expect(String(provider?.userId)).toBe(String(TO));

    // И мини-апп, вернувшись за сессией, её получает — несмотря на то, что
    // аккаунт, под которым он начинал, уже не существует.
    const linked = await call(srv().post('/api/auth/ticket/poll')).send({
      deviceCode,
    });
    expect(linked.status).toBe(200);
    expect(linked.body.status).toBe('linked');
    expect(linked.body.accessToken).toBeTruthy();
  });
});

// Направление «сайт → Telegram»: карточка на /account выписывает билет, а
// подтверждает БОТ. Это новый путь (PR про карточку объединения), и он не
// покрывается ни HTTP-approve выше, ни юнит-тестом сервиса: здесь важно, что
// сайт, начавший с одного аккаунта, забирает опросом сессию ДРУГОГО — того,
// кто подтвердил, — и что данные при этом переехали к нему.
describeOnRealDb('объединение, подтверждённое в боте', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const SITE = 700_000_000_000_021n; // веб-аккаунт, просит объединить
  const TG = 700_000_000_000_022n; // аккаунт в Telegram, подтверждает
  const ALL = [SITE, TG];

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
  });

  beforeEach(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    for (const id of ALL) {
      await prisma.user.upsert({
        where: { id },
        update: {},
        create: { id },
      });
    }
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });

  it('бот подтвердил — данные у него, а сайт забрал сессию опросом', async () => {
    await prisma.rating.create({
      data: {
        userId: SITE,
        needId: 'safety',
        value: 5,
        date: '2026-08-30',
      },
    });

    // Билет выписывает САЙТ: источник — его аккаунт.
    const started = await app.get(LoginTicketService).start({
      intent: 'link',
      provider: 'google',
      requesterUserId: SITE,
      hostId: 'web',
      deviceLabel: 'Chrome · Windows',
    });

    // Подтверждает бот — тем же методом, что зовёт telegram.link.service.
    const { merged } = await app
      .get(TicketLinkService)
      .approve(started.userCode, TG);
    expect(merged).toBe(true);

    // Данные переехали к подтвердившему, веб-аккаунта больше нет.
    expect(
      await prisma.rating.findMany({ where: { userId: TG } }),
    ).toHaveLength(1);
    expect(await prisma.user.findUnique({ where: { id: SITE } })).toBeNull();

    // И сайт, вернувшись за сессией, получает её — хотя аккаунт, под которым
    // он начинал, уже не существует.
    const linked = await request(app.getHttpServer())
      .post('/api/auth/ticket/poll')
      .set('x-requested-with', 'webapp')
      .send({ deviceCode: started.deviceCode });
    expect(linked.status).toBe(200);
    expect(linked.body.status).toBe('linked');
    expect(linked.body.accessToken).toBeTruthy();
  });

  // Двойной тап «Это я» (аудит 2026-10, backend#22). Атомарность захвата —
  // `UPDATE … WHERE approvedUserId IS NULL` — свойство Postgres: поддельная
  // Prisma из юнит-спеков выполняет вызовы по одному и гонки не воспроизводит.
  const startFromSite = () =>
    app.get(LoginTicketService).start({
      intent: 'link',
      provider: 'google',
      requesterUserId: SITE,
      hostId: 'web',
      deviceLabel: 'Chrome · Windows',
    });

  it('два тапа одновременно: слияние один раз, оба без ошибки, у билета один хозяин', async () => {
    await prisma.rating.create({
      data: { userId: SITE, needId: 'safety', value: 5, date: '2026-08-30' },
    });
    const started = await startFromSite();
    const links = app.get(TicketLinkService);

    const results = await Promise.all([
      links.approve(started.userCode, TG),
      links.approve(started.userCode, TG),
    ]);

    expect(results).toContainEqual({ merged: true });
    expect(results).toContainEqual({ merged: false, repeat: true });
    expect(
      await prisma.rating.findMany({ where: { userId: TG } }),
    ).toHaveLength(1);
    const row = await prisma.loginTicket.findUnique({
      where: {
        userCodeHash: app.get(LoginTicketService).hash(started.userCode),
      },
    });
    expect(row?.approvedUserId).toBe(TG);
    expect(row?.userId).toBe(TG);
  });

  it('тап после того, как сайт забрал сессию: повтор, а не «код не найден»', async () => {
    const started = await startFromSite();
    const links = app.get(TicketLinkService);
    await links.approve(started.userCode, TG);
    const polled = await app.get(LoginTicketService).poll(started.deviceCode);
    expect(polled.status).toBe('linked');

    await expect(links.approve(started.userCode, TG)).resolves.toEqual({
      merged: false,
      repeat: true,
    });
  });

  it('код объединения не годится для входа — approveLogin его отвергает', async () => {
    const started = await app.get(LoginTicketService).start({
      intent: 'link',
      provider: 'google',
      requesterUserId: SITE,
      hostId: 'web',
      deviceLabel: '',
    });

    await expect(
      app.get(LoginTicketService).approveLogin(started.userCode, TG),
    ).rejects.toThrow();
  });
});
