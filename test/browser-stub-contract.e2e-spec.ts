// Сверка заглушки браузерного смока с настоящим сервером (ci-alarm #903: стаб
// отвечал `{}` там, где сервер отдаёт массив, и смок был красным 8 дней).
// Каждая ручка из экспортируемых карт «МЕТОД /путь» → тело в
// e2e-browser/support/stubFixtures.ts уходит в НАСТОЯЩИЙ AppModule от имени
// того, кого изображает стаб: клиент без данных, форма обращения «ты»
// выбрана, дисклеймер принят. Статус и тело сверяются; у каждой ручки свой
// свежий пользователь, чтобы POST не менял ответ соседних GET.
// Карты подхватываются сами: любой экспорт-объект с ключами «МЕТОД /путь»,
// кроме STATUS (там статусы). Карта с ANON/PUBLIC в имени уходит без токена —
// так сверяются и ответы гостю (e2e-browser/support/stubPublic.ts). Кабинет
// (CABINET_FIXTURES, e2e-browser/support/therapistCabinet.ts) уходит от имени
// терапевта с офлайн-клиентом — оба заводятся так же, свежими на каждую ручку;
// карточку с данными (CABINET_DATA_FIXTURES, cabinetData.ts) — записи заводятся её ручками;
// клиента с оценками (clientData.ts) — оценки заводятся POST /api/rating; клиента терапевта со своим
// аккаунтом (liveClientData.ts) — приглашение, join и записи ручками терапевта или клиента.
// Админку (ADMIN_FIXTURES, stubAdmin.ts) — по ключу x-admin-key, сверка по форме (shapeDiff).
// Живая база (buildRealDbTestApp, джоба `migrations`). Фейковая Prisma тут не
// годится: на ней часть ручек отвечает не так, как сервер.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as stubFixtures from '../e2e-browser/support/stubFixtures';
import { PUBLIC_FIXTURES } from '../e2e-browser/support/stubPublic';
import {
  CABINET_FIXTURES,
  OFFLINE_CLIENT,
} from '../e2e-browser/support/therapistCabinet';
import { CONSENT_VERSION } from '../e2e-browser/support/consentVersion';
import {
  CABINET_DATA_FIXTURES,
  CABINET_DATA_SEED,
  CABINET_DATA_VOLATILE,
} from '../e2e-browser/support/cabinetData';
import {
  CLIENT_DATA_VOLATILE,
  LAST_RATING,
  clientDataFixtures,
  clientDataSeed,
} from '../e2e-browser/support/clientData';

// Сервер считает дни клиента по Москве (поясу по умолчанию), сид — по поясу
// раннера: с 21:00 UTC окно недели съезжало на день. Дни сида — московские.
jest.mock('../e2e-browser/support/stubRating', () => ({
  ...jest.requireActual<object>('../e2e-browser/support/stubRating'),
  dayBack: (back: number) =>
    new Date(Date.now() - back * 86_400_000).toLocaleDateString('en-CA', {
      timeZone: 'Europe/Moscow',
    }),
}));
import { FIRST_ENTRY } from '../e2e-browser/support/firstEntryData';
import { TOTP_ACCOUNT } from '../e2e-browser/support/totpData';
import { ADMIN_FIXTURES } from '../e2e-browser/support/stubAdmin';
import * as admin from './e2e-support/stub-contract-admin';
import { ANALYTICS_EVENTS } from '../src/analytics/analytics.constants';
import { LoginTicketService } from '../src/auth/login-ticket/login-ticket.service';
import { TestApp } from './e2e-support/build-test-app';
import { buildRealDbTestApp } from './e2e-support/build-real-db-test-app';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';
import { therapistWithClient } from './e2e-support/stub-contract-cabinet';
import { liveCase } from './e2e-support/stub-contract-live';
import { LIVE_DATA } from '../e2e-browser/support/liveClientData';
import {
  SUBSCRIPTION_MINE,
  SUBSCRIPTION_ROW,
} from '../e2e-browser/support/subscriptionData';
import { signAccessToken } from './e2e-support/jwt';

const KEY_RE = /^(GET|POST|PUT|PATCH|DELETE) \/\S*$/;
const MAPS = [
  ...Object.entries(stubFixtures),
  ['PUBLIC_FIXTURES', PUBLIC_FIXTURES],
].filter(
  ([name, v]) =>
    name !== 'STATUS' &&
    v !== null &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length > 0 &&
    Object.keys(v).every((k) => KEY_RE.test(k)),
) as [string, Record<string, unknown>][];
const isGuest = (map: string) => /ANON|PUBLIC/i.test(map);
const STATUS = stubFixtures.STATUS;

// Поля, которые законно различаются между прогонами: сравниваются по типу.
// Путь: `*` — любой элемент массива, остальное — имена ключей.
const VOLATILE: Record<string, Record<string, string>> = {
  'GET /api/articles': {
    '*.id': 'autoincrement: номер зависит от порядка сида и прошлых прогонов',
    '*.updatedAt': 'время вставки сида в БД, не дата статьи',
  },
  'GET /api/auth/me': {
    userId: 'id пользователя кейса: у каждой ручки свой',
  },
  'POST /api/auth/refresh': {
    accessToken: 'JWT с временем выдачи: каждый раз другая строка',
  },
  'POST /api/auth/ticket/start': {
    deviceCode: 'случайные 64 hex на каждый билет',
    userCode: 'случайный код подтверждения на каждый билет',
  },
  'POST /api/diary/mode': {
    id: 'autoincrement: номер выдаёт база',
    userId: 'id пользователя кейса: у каждой ручки свой',
    createdAt: 'время записи',
  },
  'POST /api/safe-place': {
    userId: 'id пользователя кейса: у каждой ручки свой',
    updatedAt: 'время записи',
  },
  'GET /api/therapy/clients': {
    '*.telegramId': 'офлайн-клиент — минус id связи, его выдаёт база',
    '*.urlCode': 'случайный код адреса карточки',
    '*.relationCreatedAt': 'время создания связи',
  },
  [`POST /api/therapy/mode-maps/${OFFLINE_CLIENT.urlCode}`]: {
    id: 'autoincrement: номер выдаёт база',
    therapistId: 'id терапевта кейса: у каждой ручки свой',
    clientId: 'офлайн-клиент — минус id связи, его выдаёт база',
    createdAt: 'время записи',
    updatedAt: 'время записи',
  },
  ...CABINET_DATA_VOLATILE,
};

// Валидные тела POST по DTO. Ручки без записи здесь — красное, не пропуск.
const BODIES: Record<string, unknown> = {
  'POST /api/activity': {},
  'POST /api/disclaimer': { version: CONSENT_VERSION },
  'POST /api/event': { name: ANALYTICS_EVENTS[0] },
  'POST /api/public-event': {
    name: 'asset_recovered',
    meta: { kind: 'css', attempts: 1 },
  },
  'POST /api/init': { timezone: 'Europe/Moscow' },
  'POST /api/auth/refresh': {},
  'POST /api/settings': { notifyEnabled: true },
  // Тело, которое шлёт страница /login (shared/src/auth/useLoginTicket.ts).
  'POST /api/auth/ticket/start': {
    intent: 'login',
    provider: 'vk',
    hostId: 'web',
  },
  // deviceCode подставляется из настоящего старта: на неизвестный код сервер
  // отвечает expired, а стаб изображает билет, который ещё никто не подтвердил.
  'POST /api/auth/ticket/poll': {},
  'POST /api/diary/mode': { modeId: 'vulnerable_child', situation: 'Спор' },
  'POST /api/safe-place': { description: 'Дача. Вижу: Веранда' },
  'POST /api/rating': LAST_RATING, // финал дня клиента с данными (clientData.ts)
  'POST /api/therapy/therapist-view': { on: true }, // переключатель «Клиент / Терапевт»
  // Терапевт создаёт пустую карту офлайн-клиенту (useNewMap → createModeMap).
  [`POST /api/therapy/mode-maps/${OFFLINE_CLIENT.urlCode}`]: {
    title: 'Холст 1',
    kind: 'free',
  },
};

// Ручки, которым без query сервер отвечает 400: стаб матчит путь без query.
const QUERIES: Record<string, string> = {
  'GET /api/practices': '?needId=attachment',
  'GET /api/note': '?date=2026-11-10', // tracker.controller.ts: без календарного дня — 400
};

function mask(value: unknown, path: string[]): unknown {
  if (path.length === 0) return value === null ? null : typeof value;
  const [head, ...rest] = path;
  if (head === '*' && Array.isArray(value)) {
    return value.map((v) => mask(v, rest));
  }
  if (value && typeof value === 'object' && head in value) {
    const o = value as Record<string, unknown>;
    return { ...o, [head]: mask(o[head], rest) };
  }
  return value;
}
function masked(
  key: string,
  body: unknown,
  volatile: Record<string, Record<string, string>> = VOLATILE,
): unknown {
  return Object.keys(volatile[key] ?? {}).reduce(
    (acc, p) => mask(acc, p.split('.')),
    body,
  );
}

describe('заглушка браузерного смока ↔ настоящие ответы сервера', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];
  // id ≥ 1e15 — веб-пользователь без Telegram: notifyReachable=false, как в стабе.
  const BASE = 1_000_000_000_001_000n;
  const secret = () => process.env.JWT_SECRET as string;
  const cases = MAPS.flatMap(([name, map]) =>
    Object.entries(map).map(([key, fixture]) => ({ name, key, fixture })),
  );
  const ids = cases.map((_, i) => BASE + BigInt(i + 1));
  const cabinet = Object.entries(CABINET_FIXTURES).map(
    ([key, fixture], i) =>
      [key, fixture, BASE + 1_000n + BigInt(i + 1)] as const,
  );
  const cabinetData = Object.entries(CABINET_DATA_FIXTURES).map(
    ([key, fixture], i) =>
      [key, fixture, BASE + 2_000n + BigInt(i + 1)] as const,
  );
  const clientData = Object.entries(clientDataFixtures()).map(
    ([key, fixture], i) =>
      [key, fixture, BASE + 3_000n + BigInt(i + 1)] as const,
  );
  const firstEntry = Object.entries({ ...FIRST_ENTRY, ...TOTP_ACCOUNT }).map(
    ([key, c], i) => [key, c, BASE + 4_000n + BigInt(i + 1)] as const,
  );
  // Пара на кейс: терапевт и клиент.
  const live = Object.entries(LIVE_DATA).map(
    ([key, c], i) =>
      [
        key,
        c,
        [BASE + 5_000n + BigInt(2 * i + 1), BASE + 5_000n + BigInt(2 * i + 2)],
      ] as const,
  );
  const allIds = [
    ...ids,
    ...[...cabinet, ...cabinetData, ...clientData].map(([, , id]) => id),
    ...firstEntry.map(([, , id]) => id),
    ...live.flatMap(([, , pair]) => pair),
  ];
  // У Subscription нет FK на пользователя: строку чистим сами (cleanupOwnershipFixtures её не видит).
  const SUBSCRIBER = BASE + 6_001n;
  const dropSubscription = () =>
    prisma.subscription.deleteMany({ where: { userId: SUBSCRIBER } });

  beforeAll(async () => {
    // Всегда живая база, не по флагу окружения: на фейке спек ничего не доказывает.
    process.env.ADMIN_BOOKING_KEY = admin.ADMIN_KEY; // ConfigService читает env при сборке
    ({ app, prisma } = await buildRealDbTestApp());
    await cleanupOwnershipFixtures(prisma, [...allIds, SUBSCRIBER]);
    await dropSubscription();
  });
  afterAll(async () => {
    await dropSubscription();
    await cleanupOwnershipFixtures(prisma, [...allIds, SUBSCRIBER]);
    await app.close();
  });

  /** Настоящий старт билета входа: deviceCode и userCode. */
  async function startTicket(): Promise<Record<string, string>> {
    const start = await request(app.getHttpServer())
      .post('/api/auth/ticket/start')
      .set('x-requested-with', 'webapp')
      .send({ intent: 'login', provider: 'vk' });
    return start.body as Record<string, string>;
  }

  /** Куку refresh выдаёт настоящий вход по тикету. */
  async function refreshCookie(userId: bigint): Promise<string> {
    const { deviceCode, userCode } = await startTicket();
    // Вход в браузере одобряет аккаунт со способом входа кроме Telegram.
    await prisma.authProvider.create({
      data: { userId, provider: 'vk', providerId: `e2e-stub-${userId}` },
    });
    await app.get(LoginTicketService).approveLogin(userCode, userId);
    const polled = await request(app.getHttpServer())
      .post('/api/auth/ticket/poll')
      .set('x-requested-with', 'webapp')
      .send({ deviceCode });
    const raw = polled.headers['set-cookie'] as unknown as string[];
    return raw.find((c) => c.startsWith('refresh_token='))!.split(';')[0];
  }

  /** Ручка от имени `token` (null — гость), как её зовёт сайт; статус и тело — как у стаба. */
  async function expectLikeStub(
    key: string,
    fixture: unknown,
    opts: {
      path: string;
      token: string | null;
      body?: unknown;
      cookie?: string | null;
      status?: number;
      volatile?: Record<string, Record<string, string>>;
    },
  ): Promise<void> {
    const method = key.split(' ')[0];
    let req = request(app.getHttpServer())[method === 'GET' ? 'get' : 'post'](
      opts.path + (QUERIES[key] ?? ''),
    );
    if (opts.token) req = req.set('Authorization', `Bearer ${opts.token}`);
    if (method !== 'GET') {
      if (!(key in BODIES)) {
        throw new Error(`${key}: нет валидного тела в BODIES спека сверки`);
      }
      // CSRF как у сайта (requireCsrf): заголовок x-requested-with.
      req = req
        .set('x-requested-with', 'webapp')
        .send((opts.body ?? BODIES[key]) as object);
    }
    if (opts.cookie) req = req.set('Cookie', opts.cookie);
    const res = await req;

    const status =
      opts.status ?? STATUS[key] ?? (method === 'POST' ? 201 : 200);
    expect({ key, status: res.status }).toEqual({ key, status });
    if (fixture === null) {
      expect({ key, body: res.text }).toEqual({ key, body: '' });
    } else {
      expect({ key, body: masked(key, res.body, opts.volatile) }).toEqual({
        key,
        body: masked(key, fixture, opts.volatile),
      });
    }
  }

  it('карты фикстур найдены и непусты', () => {
    expect(MAPS.map(([n]) => n)).toContain('FIXTURES');
    expect(cases.length).toBeGreaterThan(0);
    expect(cabinet.length).toBeGreaterThan(0);
  });

  it.each(cases.map((c, i) => [c.key, c, ids[i]] as const))(
    '%s',
    async (key, { name, fixture }, userId) => {
      await prisma.user.create({
        data: {
          id: userId,
          role: 'CLIENT',
          addressForm: 'ty',
          disclaimerAccepted: true,
          consentVersion: CONSENT_VERSION,
        },
      });
      // Куку выдаём ДО построения запроса: supertest держит один сервер на запрос.
      const cookie =
        key === 'POST /api/auth/refresh' ? await refreshCookie(userId) : null;
      const body =
        key === 'POST /api/auth/ticket/poll'
          ? { deviceCode: (await startTicket()).deviceCode }
          : undefined;
      await expectLikeStub(key, fixture, {
        path: key.split(' ')[1],
        token: isGuest(name) ? null : signAccessToken(userId, secret()),
        body,
        cookie,
        // Публичные ручки — GET и @HttpCode(200): стаб отвечает на них 200.
        status: isGuest(name) ? 200 : undefined,
      });
    },
  );

  // Кабинет: у каждой ручки свой терапевт (роль и therapistMode — как после одобрения заявки)
  // и офлайн-клиент, заведённый ручкой «Новый клиент». Номер клиента выдаёт база: он встаёт в
  // путь вместо номера фикстуры, а в теле номер, код и время связи сверяются по типу (VOLATILE).
  it.each(cabinet)('кабинет: %s', async (key, fixture, therapistId) => {
    const { token, pathOf } = await therapistWithClient(
      app,
      prisma,
      therapistId,
      secret(),
    );
    await expectLikeStub(key, fixture, { path: pathOf(key), token });
  });

  // Карточка с данными: те же записи заводятся настоящими ручками (CABINET_DATA_SEED).
  it.each(cabinetData)('кабинет с данными: %s', async (key, fixture, tid) => {
    const c = await therapistWithClient(app, prisma, tid, secret());
    const seed = CABINET_DATA_SEED[key](c.clientCode);
    const made = await c.post(seed.path, seed.body);
    expect({ key, status: made.status }).toEqual({ key, status: 201 });
    await expectLikeStub(key, fixture, { path: c.pathOf(key), token: c.token });
  });

  // Клиент с данными: те же записи заводятся настоящими ручками (лимит — 10 запросов в секунду).
  it.each(clientData)(
    'клиент с данными: %s',
    async (key, fixture, userId) => {
      await prisma.user.create({
        data: {
          id: userId,
          role: 'CLIENT',
          addressForm: 'ty',
          disclaimerAccepted: true,
          consentVersion: CONSENT_VERSION,
        },
      });
      const token = signAccessToken(userId, secret());
      for (const { path, body } of clientDataSeed(key)) {
        const made = await request(app.getHttpServer())
          .post(path)
          .set('Authorization', `Bearer ${token}`)
          .set('x-requested-with', 'webapp')
          .send(body);
        expect({ key, status: made.status }).toEqual({ key, status: 201 });
        await new Promise((ok) => setTimeout(ok, 120));
      }
      await expectLikeStub(key, fixture, {
        path: key.split(' ')[1],
        token,
        volatile: CLIENT_DATA_VOLATILE,
      });
    },
    30_000,
  );

  // Свой пользователь: первый вход — нет формы обращения или согласий (FIRST_ENTRY); 2FA (TOTP_ACCOUNT).
  it.each(firstEntry)('свой пользователь: %s', async (key, c, userId) => {
    await prisma.user.create({
      data: {
        id: userId,
        role: 'CLIENT',
        addressForm: 'ty',
        disclaimerAccepted: true,
        consentVersion: CONSENT_VERSION,
        ...c.user,
      },
    });
    await expectLikeStub(key, c.fixture, {
      path: key.split(' ')[1],
      token: signAccessToken(userId, secret()),
      status: c.status,
    });
  });

  // Клиент терапевта со своим аккаунтом: связь по приглашению, записи — шагами кейса.
  it.each(live)('клиент терапевта: %s', async (key, c, [tid, cid]) => {
    const { path, token } = await liveCase(
      app,
      prisma,
      [tid, cid],
      secret(),
      key,
      c,
    );
    await expectLikeStub(key, c.fixture, {
      path,
      token,
      volatile: { [key]: c.volatile ?? {} },
    });
  });

  // Активная подписка: строку заводит платёжный вебхук, сверка кладёт её сама (subscriptionData.ts).
  it.each(Object.entries(SUBSCRIPTION_MINE))(
    'подписка: %s',
    async (key, fixture) => {
      await prisma.user.create({
        data: {
          id: SUBSCRIBER,
          role: 'CLIENT',
          addressForm: 'ty',
          disclaimerAccepted: true,
          consentVersion: CONSENT_VERSION,
        },
      });
      await prisma.subscription.create({
        data: {
          ...SUBSCRIPTION_ROW,
          userId: SUBSCRIBER,
          cancelToken: `e2e-stub-${SUBSCRIBER}`,
        },
      });
      await expectLikeStub(key, fixture, {
        path: key.split(' ')[1],
        token: signAccessToken(SUBSCRIBER, secret()),
      });
    },
  );

  // Админка: значения зависят от env и сида базы — сверяются ключи и типы полей.
  it.each(Object.entries(ADMIN_FIXTURES))('админка: %s', async (key, stub) => {
    const res = await admin.getAsAdmin(app, key);
    const got = [key, res.status, admin.shapeDiff(res.body, stub)];
    expect(got).toEqual([key, 200, []]);
  });
  it('сверка формы ловит расхождение', () => {
    expect(admin.shapeDiff({}, [])).toHaveLength(1);
    expect(admin.shapeDiff([{ a: 1, b: 2 }], [{ a: '1' }])).toHaveLength(2);
  });
});
