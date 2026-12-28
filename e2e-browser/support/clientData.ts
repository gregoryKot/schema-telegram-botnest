// Клиент с данными — экраны реестра, которым они нужны (e2e-browser/screen-registry.spec.ts):
// две недели трекера (оценка «Привязанности» раз в день) и один разбор «Критик или забота?».
// Сверку держит test/browser-stub-contract.e2e-spec.ts: те же записи заводятся настоящими ручками
// (clientDataSeed), время и производное от дня недели сравниваются по типу.
import type { StubApiHandle } from './stubApi';
import { dayBack, ratingReply } from './stubRating';
import { allFixtures, allVolatile, type DataPart } from './clientDataPart';
import { YSQ } from './clientDataYsq';
import { PLANS } from './clientDataPlans';
import { CHILDHOOD } from './clientDataChildhood';

const PARTS: DataPart[] = [YSQ, PLANS, CHILDHOOD];

const DAYS = 14;
const NEED = 'attachment';
/** Значение по дню недели: средние дней недели различаются, «лучший день» у сервера есть. */
const VALUES = [2, 4, 6, 8, 10, 6, 4];

/** Тела POST /api/rating, которыми заводятся данные: свежие первыми. */
export function clientDataRatings(): {
  needId: string;
  value: number;
  date: string;
}[] {
  return Array.from({ length: DAYS }, (_, i) => ({
    needId: NEED,
    value: VALUES[i % 7],
    date: dayBack(i),
  }));
}

// journey.controller.ts: счётчики «Моего пути» нового аккаунта.
export const JOURNEY_COUNTS_ZERO = {
  trackerDays: 0,
  notes: 0,
  schemaDiary: 0,
  modeDiary: 0,
  cases: 0,
  gratitudeDays: 0,
  practices: 0,
  plansDone: 0,
  ysqTests: 0,
  childhoodDone: false,
  beliefChecks: 0,
  letters: 0,
  flashcards: 0,
  safePlace: false,
  schemaNotes: 0,
  modeNotes: 0,
  breathingSessions: 0,
  groundingSessions: 0,
  stopSessions: 0,
  selfAnswers: 0,
  hardDayPlan: false,
};

const PHRASE = {
  phrase: 'Опять ничего не получается',
  marks: ['goal'],
  rewrite: 'Ошибка — часть пути',
};
const RATED = [
  'GET /api/streak',
  'GET /api/achievements',
  'GET /api/insights',
  'GET /api/journey',
];

// Финал дня: четыре оценки сегодня заведены, пятая (LAST_RATING) — ответ с серией.
const FOUR = ['attachment', 'autonomy', 'expression', 'play'];
export const LAST_RATING = { needId: 'limits', value: 6 };
const dayDone = () => {
  const byDay = new Map<string, Record<string, number>>();
  for (const needId of FOUR) ratingReply(byDay, { needId, value: 6 });
  return ratingReply(byDay, LAST_RATING);
};

/** Вызовы настоящих ручек, которыми сверка заводит данные ручки чтения `key`. */
export function clientDataSeed(key: string): { path: string; body: object }[] {
  if (key === 'POST /api/rating')
    return FOUR.map((needId) => ({
      path: '/api/rating',
      body: { needId, value: 6 },
    }));
  if (RATED.includes(key))
    return clientDataRatings().map((body) => ({ path: '/api/rating', body }));
  const part = PARTS.find((p) => key in p.seed);
  if (part) return part.seed[key];
  return [{ path: '/api/phrase-checks', body: PHRASE }];
}

const EARNED = ['first_day', 'streak_3', 'streak_7', 'streak_14', 'total_10'];
// InsightMetrics.getAchievements + значок пары (как в stubScreens.ts; не импортом — цикл модулей).
const ACHIEVEMENTS = [
  ...[
    'first_day',
    'streak_3',
    'streak_7',
    'streak_14',
    'streak_30',
    'streak_100',
  ],
  ...['total_10', 'total_50', 'high_day', 'all_above7', 'comeback', 'growth'],
  'pair_connected',
].map((id) => ({
  id,
  earned: EARNED.includes(id),
}));

/** Ответы клиенту с оценками поверх FIXTURES: ручки, которые сервер считает из оценок. */
export function clientDataFixtures(): Record<string, unknown> {
  const ratings = clientDataRatings();
  return {
    'GET /api/streak': {
      currentStreak: DAYS,
      longestStreak: DAYS,
      totalDays: DAYS,
      todayDone: true,
      weekDots: Array<boolean>(7).fill(true),
    },
    'GET /api/achievements': ACHIEVEMENTS,
    'POST /api/rating': dayDone(),
    'GET /api/insights': {
      weeklyStats: [
        'attachment',
        'autonomy',
        'expression',
        'play',
        'limits',
      ].map((needId) =>
        needId === NEED
          ? { needId, avg: 40 / 7, trend: '→' }
          : { needId, avg: null, trend: null },
      ),
      bestDayOfWeek: 'среда',
      worstDayOfWeek: 'воскресенье',
      totalDays: DAYS,
    },
    'GET /api/journey': {
      counts: { ...JOURNEY_COUNTS_ZERO, trackerDays: DAYS },
      items: ratings.map((_, i) => ({
        type: 'tracker_day',
        at: `2026-01-${10 + i}`,
      })),
    },
    ...allFixtures(PARTS),
    // phrase-check.controller.ts: разбор с ответом Здорового Взрослого, не в «Тёплых словах».
    'GET /api/phrase-checks': [
      {
        id: 1,
        createdAt: `${dayBack(0)}T09:00:00.000Z`,
        inWarmWords: false,
        ...PHRASE,
      },
    ],
  };
}

const dow = 'зависит от дня недели прогона';
const day = 'день сервера пользователя может отличаться от дня машины прогона';
/** Поля, которые сверка сравнивает по типу (путь: `*` — элемент массива). */
export const CLIENT_DATA_VOLATILE: Record<string, Record<string, string>> = {
  'GET /api/streak': { currentStreak: day, todayDone: day, weekDots: day },
  'POST /api/rating': { 'streak.weekDots': dow },
  'GET /api/insights': {
    bestDayOfWeek: dow,
    worstDayOfWeek: dow,
    'weeklyStats.*.avg': day,
  },
  'GET /api/journey': { 'items.*.at': day },
  ...allVolatile(PARTS),
  'GET /api/phrase-checks': {
    '*.id': 'id строки: его выдаёт база',
    '*.createdAt': 'время записи',
  },
};

const fixture = (api: StubApiHandle, keys: readonly string[]) => {
  const all = clientDataFixtures();
  for (const key of keys) api.overrides.set(key, all[key]);
};

/** Две недели оценок «на сервере» стаба и ручки, которые сервер из них считает. */
export function withRatings(api: StubApiHandle): void {
  for (const r of clientDataRatings())
    api.ratingsByDay.set(r.date, { [r.needId]: r.value });
  fixture(api, RATED);
}

/** Один разбор «Критик или забота?» в истории. */
export const withPhraseCheck = (api: StubApiHandle) =>
  fixture(api, ['GET /api/phrase-checks']);
