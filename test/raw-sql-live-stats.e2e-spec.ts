// Весь отчёт /stats на РЕАЛЬНОМ Postgres. Двадцать сервисов метрик написаны
// сырым SQL ($queryRaw), и до 2026-09-13 каждый из них проверялся только
// моком, который отвечает что угодно. Инцидент того дня (бронирование:
// `pg_advisory_xact_lock` возвращает void, Prisma 7 с driver-adapter не
// читает такую колонку — 12 зелёных юнитов, 500 у каждого клиента) показал,
// что свойство драйвера доказывается только живой базой. Здесь исполняется
// ровно то, что делает команда /stats (telegram.admin.service.ts): core-отчёт
// BotAdminStatsService + StatsReportService.render() — дважды: на базе как
// есть (пустое состояние, правило №8: без «NaN/undefined») и после фикстур,
// чтобы ветки группировки по meta реально прошли через драйвер.
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaService } from '../src/prisma/prisma.service';
import { BotAdminStatsService } from '../src/stats/bot.admin-stats.service';
import { StatsReportService } from '../src/stats/stats-report.service';
import { BLOCK_FAILED_MARK } from '../src/stats/stats-settle';
import { buildStatsReport } from './e2e-support/stats-report.factory';
import { countYsqFunnel } from '../src/stats/ysq-funnel-metrics';

const USER_ID = 999_000_000_010n;
// Пользователи у границ когорт D1 (±5 ч). Диапазон 21..25 свободен: 011 занят
// USER_ID соседнего raw-sql-live-infra (оба спека идут одним шагом джобы
// migrations, общая база), 001/002 — read-after-write.
const EDGE_IDS = [21n, 22n, 23n, 24n, 25n].map((i) => 999_000_000_000n + i);
// Воронка теста схем: 026 и 027 прошли тест (клиент уже удалил прогресс),
// 028 проходит повторно (handleRetake удалил YsqResult, история осталась).
// Двое прошедших против одного прогресса — прежний счёт по YsqProgress дал бы
// «Начали: 1 · дошли до конца: 2», и спек краснел бы на старом коде.
const YSQ_DONE_IDS = [999_000_000_026n, 999_000_000_027n];
const YSQ_RETAKE_ID = 999_000_000_028n;
const CHANNEL_IDS = [999_000_000_029n, 999_000_000_030n];
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
// Маркер в meta анонимных событий (userId = null) — по нему спек чистит за
// собой; лишний ключ метрикам не мешает: они читают только свои поля.
const MARK = 'raw-sql-live';
// Бронь не в рублях для блока «Сессии не в рублях»: токен — для чистки.
const CURRENCY_TOKEN = 'raw-sql-live-currency';

/** Отчёт обязан быть текстом для человека: без следов сломанной арифметики. */
function expectSaneReport(text: string): void {
  expect(text.length).toBeGreaterThan(50);
  expect(text).not.toMatch(/NaN|undefined|\[object Object\]|null/);
  // /stats переживает упавший блок (stats-settle.ts), подставляя заглушку, —
  // поэтому битый SQL больше не бросает из render() и без этой проверки
  // живой спек позеленел бы на сломанном запросе (правило №18).
  expect(text).not.toContain(BLOCK_FAILED_MARK);
}

// События с userId — по одному на каждую ветку метрик пользователя; meta —
// в форме, которую пишет AnalyticsController.sanitizeMeta (без PII).
const USER_EVENTS: Array<{ name: string; meta?: Record<string, unknown> }> = [
  { name: 'share_card', meta: { kind: 'need' } },
  { name: 'crisis_card_shown', meta: { via: 'diary' } },
  { name: 'outbox_flush', meta: { ok: 'true', recovered: 1 } },
  { name: 'onboarding_step', meta: { step: 'needs' } },
  { name: 'breath_start' },
  { name: 'quiz_started', meta: { quiz: 'schemas', src: 'web' } },
  { name: 'quiz_completed', meta: { quiz: 'schemas', src: 'web' } },
  { name: 'practice_link_click', meta: { target: 'article' } },
  { name: 'mode_card_saved', meta: { modeId: 'vulnerable_child' } },
  { name: 'mode_entry_saved', meta: { modeId: 'vulnerable_child' } },
  { name: 'mode_test_completed' },
  { name: 'mode_chain_followup' },
  { name: 'mode_doubt_opened' },
  { name: 'warm_words_open' },
  { name: 'account_link_started' },
  { name: 'account_link_confirmed' },
  { name: 'quick_action_move', meta: { action: 'breath' } },
  { name: 'screen_block_toggle', meta: { screen: 'today', block: 'needs' } },
  { name: 'profile_pattern_open', meta: { pattern: 'abandonment' } },
  { name: 'diary_jump', meta: { to: 'pattern' } },
  // Графическая концептуализация: блок считает count/groupBy через Prisma
  // (не сырой SQL), но исполняется драйвером тем же прогоном.
  { name: 'concept_graph_open' },
  { name: 'concept_mode_linked' },
  { name: 'concept_schema_linked' },
  { name: 'concept_canvas_open' },
  { name: 'data_export' },
  { name: 'home_screen_offer', meta: { via: 'banner' } },
  { name: 'entry_deleted', meta: { type: 'belief_check' } },
  // Стёртый тест схем: приведение meta->>'attempts' к int в FILTER.
  { name: 'ysq_data_deleted', meta: { attempts: 2 } },
];
// Серверные/анонимные строки (userId IS NULL) — вход, поломки клиента, лиды.
const ANON_EVENTS: Array<{ name: string; meta: Record<string, unknown> }> = [
  { name: 'auth_rejected', meta: { host: 'telegram', reason: 'empty' } },
  // Платформа запуска (аудит 2026-10): GROUP BY по meta->>'host'/'platform'.
  { name: 'messenger_launch', meta: { host: 'telegram', platform: 'weba' } },
  // Отказ обмена подписи (2026-11): GROUP BY name/host/reason и count FILTER
  // по суткам в AuthHealthMetricsService.getMetrics — обе причины.
  {
    name: 'messenger_launch_failed',
    meta: { host: 'telegram', platform: 'ios', reason: 'expired' },
  },
  {
    name: 'messenger_launch_failed',
    meta: { host: 'telegram', platform: 'weba', reason: 'suspicious' },
  },
  { name: 'login_ticket_step', meta: { step: 'issued' } },
  // Окно Google One Tap (2026-11): count(*) FILTER по meta->>'outcome' в
  // LoginTicketMetricsService.getOneTap — все три исхода.
  { name: 'login_one_tap', meta: { outcome: 'signed_in' } },
  { name: 'login_one_tap', meta: { outcome: 'twofa' } },
  { name: 'login_one_tap', meta: { outcome: 'rejected' } },
  // Вход через VK ID и Яндекс ID (2026-11): groupBy по jsonb-колонке meta в
  // loadOauthLogin (src/stats/oauth-login-metrics.ts) — две строки одной группы
  // обязаны сложиться, ключ e2e в meta счёту не мешает.
  { name: 'login_oauth', meta: { provider: 'yandex', outcome: 'signed_in' } },
  { name: 'login_oauth', meta: { provider: 'yandex', outcome: 'signed_in' } },
  { name: 'login_oauth', meta: { provider: 'yandex', outcome: 'signed_up' } },
  { name: 'login_oauth', meta: { provider: 'vk', outcome: 'linked' } },
  { name: 'login_first_choice', meta: { provider: 'vk', answer: 'asked' } },
  { name: 'client_error', meta: { section: 'booking', source: 'webapp' } },
  { name: 'client_error', meta: { section: 'auth', source: 'miniapp' } },
  { name: 'client_error', meta: { section: 'assets', source: 'webapp' } },
  // Чья сторона (client-error-side.ts): FILTER по meta->>'side' и 'cause'.
  {
    name: 'client_error',
    meta: {
      section: 'today',
      source: 'webapp',
      side: 'theirs',
      cause: 'network',
    },
  },
  {
    name: 'client_error',
    meta: {
      section: 'cabinet',
      source: 'webapp',
      side: 'ours',
      cause: 'http5xx',
    },
  },
  // Сработавший повтор asset-recovery.js (#928): FILTER по meta->>'kind'.
  { name: 'asset_recovered', meta: { kind: 'css', attempts: 1 } },
  // Шквал (находка аудита 2026-10-11): meta.suppressed суммируется приведением
  // ::int, meta.unlogged считается FILTER'ом — оба идут через драйвер.
  {
    name: 'client_error',
    meta: { section: 'diary', source: 'webapp', suppressed: 3 },
  },
  {
    name: 'client_error',
    meta: { section: 'diary', source: 'webapp', unlogged: true },
  },
  { name: 'signup_source', meta: { src: 'web' } },
  // Кризисная карточка формы записи на визитке (аудит 2026-10, frontends#5):
  // пишется анонимно, строка отчёта считает её отдельно по meta.surface.
  { name: 'crisis_card_shown', meta: { surface: 'booking' } },
  { name: 'crisis_hotline_tapped', meta: { surface: 'booking' } },
];

describe('/stats на реальном Postgres: каждый сырой запрос исполняется драйвером', () => {
  let prisma: PrismaService;
  let admin: BotAdminStatsService;
  let report: StatsReportService;

  async function cleanup(): Promise<void> {
    await prisma.analyticsEvent.deleteMany({
      where: {
        OR: [{ userId: USER_ID }, { meta: { path: ['e2e'], equals: MARK } }],
      },
    });
    await prisma.user.deleteMany({
      where: {
        id: {
          in: [
            USER_ID,
            ...EDGE_IDS,
            ...YSQ_DONE_IDS,
            YSQ_RETAKE_ID,
            ...CHANNEL_IDS,
          ],
        },
      },
    });
    await prisma.booking.deleteMany({ where: { cancelToken: CURRENCY_TOKEN } });
  }

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    admin = new BotAdminStatsService(prisma);
    report = buildStatsReport(prisma);
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it('база как есть (в CI — пустая): оба сообщения /stats собираются без NaN/undefined', async () => {
    const [core, product] = await Promise.all([
      admin.getAdminStats(),
      report.render(),
    ]);
    expectSaneReport(core);
    expectSaneReport(product);
    // Окно Google One Tap: getOneTap отдаёт целые числа (bigint → number), а
    // на пустой базе блок говорит словами, без нулей (правило №8).
    const oneTap = await report.loginTicket.getOneTap();
    for (const n of Object.values(oneTap))
      expect(Number.isInteger(n)).toBe(true);
    if (oneTap.signedIn + oneTap.twofa + oneTap.rejected === 0)
      expect(product).toContain(
        'За неделю через окно не входили: вход через Google убран.',
      );
    // Пустое состояние (правило №8): без шквала строк про него нет.
    expect(product).not.toContain('Повторные отчёты с одного устройства');
    expect(product).not.toContain(
      'Подробности не записаны из-за общего потолка',
    );
  });

  it('после фикстур: ветки группировки по meta проходят через драйвер, новая секция booking видна в отчёте', async () => {
    await prisma.user.create({ data: { id: USER_ID } });
    await prisma.analyticsEvent.createMany({
      data: [
        ...USER_EVENTS.map((e) => ({
          userId: USER_ID,
          name: e.name,
          meta: { ...(e.meta ?? {}), e2e: MARK },
        })),
        ...ANON_EVENTS.map((e) => ({
          userId: null,
          name: e.name,
          meta: { ...e.meta, e2e: MARK },
        })),
      ],
    });

    const [core, product] = await Promise.all([
      admin.getAdminStats(),
      report.render(),
    ]);
    expectSaneReport(core);
    expectSaneReport(product);
    // Секция 'booking' события client_error (инцидент 2026-09-13) считается
    // отдельным FILTER'ом в сыром SQL — на живой базе он обязан дать ≥1.
    expect(product).toContain('Запись на консультацию');
    // Секция 'assets' (asset-recovery.js, инцидент 2026-11-04) — свой FILTER.
    expect(product).toContain('Файлы сайта не загрузились');
    expect(product).toMatch(/повтор помог: стиль — [1-9]\d* раз/);
    expect(product).toMatch(
      /На нашей стороне \(сводка в личку раз в час\): [1-9]\d* за сутки/,
    );
    expect(product).toMatch(/обрыв сети у пользователя — [1-9]\d*/);
    // Сумма meta.suppressed и счёт meta.unlogged: сырой SQL приводит jsonb-текст
    // к int на живой базе (мок $queryRaw этого не доказывает, правило №18).
    expect(product).toMatch(
      /Повторные отчёты с одного устройства: ([3-9]|\d{2,}) за неделю/,
    );
    expect(product).toMatch(
      /Подробности не записаны из-за общего потолка: [1-9]\d* —/,
    );
    // Окно Google One Tap: FILTER по meta->>'outcome' на живой базе видит все
    // три исхода фикстур, и строка блока входа попадает в общий /stats.
    const oneTap = await report.loginTicket.getOneTap();
    expect(oneTap.signedIn).toBeGreaterThanOrEqual(1);
    expect(oneTap.twofa).toBeGreaterThanOrEqual(1);
    expect(oneTap.rejected).toBeGreaterThanOrEqual(1);
    expect(product).toMatch(/Вошли одним касанием: [1-9]\d*/);
    expect(product).toMatch(/Сервер не принял вход из окна: [1-9]\d*/);
    // Вход через внешние сервисы: группировка по jsonb meta исполнена
    // драйвером; подделка с userId (USER_EVENTS её не содержит) не считается.
    expect(product).toMatch(
      /Вход через Яндекс: вошли ([3-9]|\d{2,}) раз\S* \(новых аккаунтов: [1-9]\d*\)/,
    );
    expect(product).toMatch(
      /Вход через ВКонтакте: привязали к своему аккаунту: [1-9]\d*/,
    );
    // Стёртый тест: count(DISTINCT) с FILTER по ("meta"->>'attempts')::int.
    expect(product).toMatch(
      /Стёрли результаты теста схем: [1-9]\d* раз\S* · людей: [1-9]\d*, из них проходили тест до конца: [1-9]/,
    );
    // Платформы запуска: группировка по двум ключам meta через драйвер.
    expect(product).toMatch(/Telegram · браузер, Web A — [1-9]\d* \(\d+\)/);
    // Вход в мессенджере: обмен прошёл / не прошёл по причине, группировка по
    // name и двум ключам meta, count FILTER за сутки — через драйвер.
    expect(product).toMatch(
      /Telegram за неделю: вошли [1-9]\d*, не смогли [1-9]\d* \(устарела [1-9]\d*, не сошлась [1-9]\d*\); за сутки: вошли [1-9]/,
    );
    expect(product).toMatch(
      /Без пропуска входа пришли старые окна: [1-9]\d* раз/,
    );
    // groupBy по userId (distinct-терапевты) исполнен драйвером и увидел фикстуры.
    expect(product).toMatch(/Открывали [1-9]\d* раз, терапевтов: [1-9]\d*/);
    expect(product).toMatch(/Связи режимов заполняли [1-9]\d* раз/);
    expect(product).toMatch(/Убеждения и опыт схем записывали [1-9]\d* раз/);
    // JSON-фильтр по meta.surface (countCrisis) исполнен драйвером и увидел
    // анонимные строки: обе цифры «из них в форме записи» не меньше 1.
    expect(product).toMatch(
      /в форме записи на консультацию: показали [1-9]\d*, позвонили [1-9]\d*\)/,
    );
  });

  // Аудит 2026-10-11: «начали» считались по YsqProgress, а клиент удаляет
  // прогресс при завершении — отчёт писал «Начали: 1 · дошли до конца: 3
  // (300%)». Фикстуры повторяют состояние базы ПОСЛЕ клиентских удалений
  // (шов «клиент → отчёт», правило №14); UNION трёх таблиц и чтение двух
  // bigint из скалярных подзапросов — свойство драйвера (правило №18).
  it('тест схем: прошедший без прогресса и проходящий повторно — оба в «начали» и «дошли»', async () => {
    const before = await countYsqFunnel(prisma);
    await prisma.user.createMany({
      data: [...YSQ_DONE_IDS, YSQ_RETAKE_ID].map((id) => ({ id })),
    });
    const answers = '[]';
    await prisma.ysqResult.createMany({
      data: YSQ_DONE_IDS.map((userId) => ({ userId, answers })),
    });
    await prisma.ysqResultHistory.createMany({
      data: [
        ...YSQ_DONE_IDS.map((userId) => ({ userId, answers })),
        { userId: YSQ_DONE_IDS[0], answers }, // два прохождения — один человек
        { userId: YSQ_RETAKE_ID, answers },
      ],
    });
    await prisma.ysqProgress.create({
      data: { userId: YSQ_RETAKE_ID, answers, page: 2 },
    });

    const after = await countYsqFunnel(prisma);
    expect(after.started - before.started).toBe(3);
    expect(after.completed - before.completed).toBe(3);
    expect(after.completed).toBeLessThanOrEqual(after.started);

    const product = await report.render();
    expectSaneReport(product);
    const m = product.match(/Начали: (\d+) · дошли до конца: (\d+)/);
    expect(m).not.toBeNull();
    expect(Number(m?.[2])).toBeLessThanOrEqual(Number(m?.[1]));
    expect(product).not.toContain('данные не сходятся');
  });

  // Блок «Сессии не в рублях» считает Prisma groupBy по Booking.currency
  // (не сырой SQL): колонка из миграции booking_currency читается драйвером.
  it('бронь в долларах попадает в блок «Сессии не в рублях»', async () => {
    await prisma.booking.create({
      data: {
        startsAt: new Date(Date.now() + 7 * DAY),
        durationMin: 50,
        type: 'SESSION_50',
        status: 'CONFIRMED',
        clientName: 'e2e',
        clientContact: 'e2e',
        cancelToken: CURRENCY_TOKEN,
        amount: 70,
        currency: 'USD',
      },
    });
    const product = await report.render();
    expectSaneReport(product);
    expect(product).toContain('Сессии не в рублях');
    expect(product).toMatch(/За 7 дней: [1-9]\d* \(.*[1-9]\d* в долларах\)/);
  });

  it('«только бот» за месяц: человек без дня с сайтом, сайт перекрывает бот', async () => {
    const before = (await admin.getRetentionStats()).channels30;
    const day = new Date().toISOString().slice(0, 10);
    await prisma.user.createMany({
      data: CHANNEL_IDS.map((id) => ({ id })),
    });
    await prisma.appActivity.createMany({
      data: [
        { userId: CHANNEL_IDS[0], date: day, source: 'bot' },
        { userId: CHANNEL_IDS[1], date: day, source: 'app' },
      ],
    });
    const after = (await admin.getRetentionStats()).channels30;
    expect(after.active - before.active).toBe(2);
    expect(after.onlyBot - before.onlyBot).toBe(1);
  });

  // Аудит 2026-10: createdAt — timestamp без зоны, а `now()` в SQL когорт
  // брался в зоне сессии. Свойство «Date-параметр не сдвигается зоной» —
  // свойство Postgres и адаптера pg, не нашего кода (правило №18), поэтому
  // второй клиент живёт в зоне Sydney по-настоящему (startup-параметр
  // соединения, а не SET на одном коннекте пула).
  describe('когорты не зависят от TimeZone сессии', () => {
    let sydney: PrismaClient;

    beforeAll(async () => {
      sydney = new PrismaClient({
        adapter: new PrismaPg({
          connectionString: process.env.DATABASE_URL ?? '',
          options: '-c TimeZone=Australia/Sydney',
        }),
      });
      await sydney.$connect();
    });

    afterAll(async () => {
      await sydney.$disconnect();
    });

    it('предусловие: второй клиент действительно сидит в Australia/Sydney', async () => {
      const [{ TimeZone: tz }] = await sydney.$queryRaw<
        Array<{ TimeZone: string }>
      >`SHOW TimeZone`;
      expect(tz).toBe('Australia/Sydney');
    });

    it('D1 одинаков в UTC и в Sydney, граница сдвигается ровно на фикстуры', async () => {
      const adminSydney = new BotAdminStatsService(sydney as PrismaService);
      const before = (await admin.getRetentionStats()).d1.cohort;

      // Окно D1 — [now-8д, now-1д). Внутри: [0] now-1д-5ч и [2] now-8д+5ч;
      // снаружи: [1] now-1д+5ч, [3] now-1д+6ч и [4] now-8д-5ч. Снаружи у
      // верхней границы две, а не одна: сдвиг зоны (-10/-11 ч) у прежнего
      // предиката выносит их внутрь, а [2] наружу — счёт расходится (3 вместо
      // 2), а не совпадает по случайности.
      const now = Date.now();
      const at = (ms: number) => new Date(now + ms);
      await prisma.user.createMany({
        data: [
          { id: EDGE_IDS[0], createdAt: at(-DAY - 5 * HOUR) },
          { id: EDGE_IDS[1], createdAt: at(-DAY + 5 * HOUR) },
          { id: EDGE_IDS[2], createdAt: at(-8 * DAY + 5 * HOUR) },
          { id: EDGE_IDS[3], createdAt: at(-DAY + 6 * HOUR) },
          { id: EDGE_IDS[4], createdAt: at(-8 * DAY - 5 * HOUR) },
        ],
      });

      const utc = (await admin.getRetentionStats()).d1.cohort;
      const syd = (await adminSydney.getRetentionStats()).d1.cohort;
      expect(utc - before).toBe(2);
      expect(syd).toBe(utc);

      // Контрольный образец (правило №15 п.2): прежний предикат с now() в
      // зоне Sydney (+10/+11) считает членство по-другому — значит, фикстуры
      // стоят на границе, а тест умеет краснеть. Сравниваем состав, а не
      // число: сдвиг выносит одну фикстуру внутрь и одну наружу, и счёт
      // совпал бы случайно.
      const legacyIds = (
        await sydney.$queryRaw<Array<{ id: bigint }>>`
          SELECT u.id FROM "User" u
          WHERE u."createdAt" >= now() - make_interval(days => ${8})
            AND u."createdAt" <  now() - make_interval(days => ${1})
            AND u.id = ANY(${EDGE_IDS})
          ORDER BY u.id
        `
      ).map((r) => r.id);
      expect(legacyIds).toHaveLength(3);
      expect(legacyIds).not.toContain(EDGE_IDS[2]);
    });

    it('весь /stats под Sydney собирается без NaN/undefined', async () => {
      const core = await new BotAdminStatsService(
        sydney as PrismaService,
      ).getAdminStats();
      const product = await buildStatsReport(sydney as PrismaService).render();
      expectSaneReport(core);
      expectSaneReport(product);
    });
  });

  it('повторный прогон на той же базе — идемпотентен (фикстуры вычищены)', async () => {
    await cleanup();
    const rows = await prisma.analyticsEvent.count({
      where: { meta: { path: ['e2e'], equals: MARK } },
    });
    expect(rows).toBe(0);
  });
});
