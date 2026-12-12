// Клиент со своим аккаунтом, подключённый к терапевту по приглашению: задание-дневник и карта от
// терапевта; ушёл сам — у терапевта в «Бывших клиентах». Сверка (browser-stub-contract) заводит пару
// настоящими ручками и шагами `seed`, номера клиента и карты в путях заменяет выданными базой.
import type { StubApiHandle } from './stubApi';

/** Клиент терапевта «Анна» (stubTherapy.ts): номер — id его аккаунта. */
export const LIVE_CLIENT = { telegramId: 4300000000002, name: 'Ирина' };
/** Номер карты от терапевта в путях стаба. */
export const LIVE_MAP_ID = 7101;
/** Код карточки бывшего клиента: им сайт адресует его записи (Т8, clientCodes.ts). */
export const LIVE_FORMER_CODE = 'mnpqrsab';
const C = LIVE_CLIENT.telegramId;
const THERAPIST = 4300000000001; // partnerId связи в stubTherapy.ts
const T = '2026-11-01T09:00:00.000Z';

export interface LiveStep {
  as: 'therapist' | 'client';
  method: 'POST' | 'DELETE';
  path: string;
  body?: object;
  /** id из ответа встаёт в пути вместо LIVE_MAP_ID. */
  mapId?: true;
}
export interface LiveCase {
  /** Кто читает ручку на стабе. */
  reader: 'therapist' | 'client';
  /** Шаги настоящими ручками после приглашения; `c` — номер клиента, выданный сверкой. */
  seed: (c: string) => LiveStep[];
  fixture: unknown;
  /** Поля, которые сверка сравнивает по типу (путь: `*` — элемент массива). */
  volatile?: Record<string, string>;
}

const LIVE_TASK_TEXT = 'Дневник схем: три записи до следующей сессии';
const task = (c: string): LiveStep => ({
  as: 'therapist',
  method: 'POST',
  path: '/api/therapy/tasks',
  body: { clientId: c, type: 'schema_diary', text: LIVE_TASK_TEXT },
});
const map = (c: string): LiveStep => ({
  as: 'therapist',
  method: 'POST',
  path: `/api/therapy/mode-maps/${c}`,
  body: { title: 'Ситуация 1', kind: 'problem' },
  mapId: true,
});
const left: LiveStep = {
  as: 'client',
  method: 'DELETE',
  path: '/api/therapy/relation',
};

const db = 'id строки: его выдаёт база';
const at = 'время записи';
const pair = 'номера терапевта и клиента кейса: свои у каждой ручки';
const META = {
  id: LIVE_MAP_ID,
  title: 'Ситуация 1',
  kind: 'problem',
  createdAt: T,
  updatedAt: T,
};
/** Карточка бывшего клиента: записей терапевта о нём нет. */
const formerCard = (sub: string, fixture: unknown): [string, LiveCase] => [
  `GET /api/therapy/former-clients/${LIVE_FORMER_CODE}/${sub}`,
  { reader: 'therapist', seed: () => [left], fixture },
];

export const LIVE_DATA: Record<string, LiveCase> = {
  'GET /api/therapy/tasks': {
    reader: 'client',
    seed: (c) => [task(c)],
    fixture: [
      {
        id: 1,
        userId: C,
        assignedBy: THERAPIST,
        type: 'schema_diary',
        text: LIVE_TASK_TEXT,
        targetDays: null,
        needId: null,
        dueDate: null,
        done: null,
        completedAt: null,
        catalogId: null,
        createdAt: T,
      },
    ],
    volatile: {
      '*.id': db,
      '*.userId': pair,
      '*.assignedBy': pair,
      '*.createdAt': at,
    },
  },
  'GET /api/therapy/my-mode-maps': {
    reader: 'client',
    seed: (c) => [map(c)],
    fixture: [
      { id: LIVE_MAP_ID, title: META.title, kind: META.kind, updatedAt: T },
    ],
    volatile: { '*.id': db, '*.updatedAt': at },
  },
  [`GET /api/therapy/my-mode-maps/${LIVE_MAP_ID}`]: {
    reader: 'client',
    seed: (c) => [map(c)],
    fixture: {
      ...META,
      therapistId: THERAPIST,
      clientId: C,
      nodes: [],
      edges: [],
      needRatings: [],
    },
    volatile: {
      id: db,
      therapistId: pair,
      clientId: pair,
      createdAt: at,
      updatedAt: at,
    },
  },
  'GET /api/therapy/former-clients': {
    reader: 'therapist',
    seed: () => [left],
    fixture: {
      clients: [
        {
          telegramId: C,
          urlCode: LIVE_FORMER_CODE,
          name: LIVE_CLIENT.name,
          clientAlias: null,
          endedAt: T,
        },
      ],
    },
    volatile: {
      'clients.*.telegramId': pair,
      'clients.*.urlCode': 'случайный код адреса карточки',
      'clients.*.endedAt': at,
    },
  },
  ...Object.fromEntries([
    formerCard('notes', { notes: [], total: 0 }),
    formerCard('conceptualization', null),
    formerCard('mode-maps', []),
    formerCard('plan', []),
    formerCard('path', { path: null }),
  ]),
};

/** Положить в стаб ответы ручек `keys` (клиенту — ещё и связь с терапевтом). */
function withLive(api: StubApiHandle, keys: readonly string[]): void {
  for (const key of keys) {
    if (LIVE_DATA[key].reader === 'client') api.therapy.connected = true;
    api.overrides.set(key, LIVE_DATA[key].fixture);
  }
}

const FORMER = Object.keys(LIVE_DATA).filter((k) =>
  k.includes('former-clients'),
);
export const withTask = (api: StubApiHandle) =>
  withLive(api, ['GET /api/therapy/tasks']);
export const withTherapistMap = (api: StubApiHandle) =>
  withLive(api, [
    'GET /api/therapy/my-mode-maps',
    `GET /api/therapy/my-mode-maps/${LIVE_MAP_ID}`,
  ]);
export const withFormerClient = (api: StubApiHandle) => withLive(api, FORMER);
