// Клиент с пройденным тестом на схемы (ysq.controller.ts) и своими схемой и режимом в профиле
// (profile.service.ts): «Удалить результаты теста», «Выраженные схемы», листы «Мои паттерны».
import type { StubApiHandle } from './stubApi';
import { useKeys, type DataPart } from './clientDataPart';
import { computeActiveSchemas, computeYsqScores } from '../../src/utils/ysq';
import { dayBack } from './stubRating';

/** Тело POST /api/ysq-result: 116 ответов «5» — активны все схемы. */
export const YSQ_ANSWERS = Array<number>(116).fill(5);
const MINE = { mySchemaIds: ['abandonment'], myModeIds: ['vulnerable_child'] };

const fixtures = (): Record<string, unknown> => ({
  'GET /api/profile': {
    name: null,
    role: 'CLIENT',
    ysq: {
      completedAt: `${dayBack(0)}T09:00:00.000Z`,
      activeSchemaIds: computeActiveSchemas(YSQ_ANSWERS),
    },
    notifications: {
      enabled: true,
      reminderEnabled: true,
      timezone: 'Europe/Moscow',
      localHour: 21,
    },
    streak: 0,
    lastActivity: {
      needsTracker: null,
      schemaDiary: null,
      modeDiary: null,
      gratitudeDiary: null,
    },
    ...MINE,
    unreadableLists: [],
  },
  'GET /api/ysq-history': [
    {
      id: 1,
      completedAt: `${dayBack(0)}T09:00:00.000Z`,
      scores: computeYsqScores(YSQ_ANSWERS),
    },
  ],
});

const RESULT = { path: '/api/ysq-result', body: { answers: YSQ_ANSWERS } };
const seed: DataPart['seed'] = {
  'GET /api/profile': [RESULT, { path: '/api/settings', body: MINE }],
  'GET /api/ysq-history': [RESULT],
};

const volatile: DataPart['volatile'] = {
  'GET /api/profile': { 'ysq.completedAt': 'время записи' },
  'GET /api/ysq-history': {
    '*.id': 'id строки: его выдаёт база',
    '*.completedAt': 'время записи',
  },
};

export const YSQ: DataPart = {
  get fixtures() {
    return fixtures();
  },
  seed,
  volatile,
};
export const withYsq = (api: StubApiHandle) =>
  useKeys(api, YSQ, ['GET /api/ysq-history']);
/** Тест пройден, одна своя схема и один свой режим. */
export const withPatterns = (api: StubApiHandle) =>
  useKeys(api, YSQ, ['GET /api/ysq-history', 'GET /api/profile']);
