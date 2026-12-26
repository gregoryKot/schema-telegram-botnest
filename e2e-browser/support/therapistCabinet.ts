// Кабинет терапевта в браузерном смоке: тот же стаб формы сервера (stubApi), поверх — ответы
// терапевту с одним офлайн-клиентом через `api.overrides` (ключ — метод и путь, как в FIXTURES).
// Каждую ручку сверяет test/browser-stub-contract.e2e-spec.ts: терапевт и клиент заводятся настоящими ручками.
import type { Page } from '@playwright/test';
import type { StubApiHandle } from './stubApi';
import { FIXTURES } from './stubFixtures';

/** Имя терапевта в профиле — User.firstName. */
export const THERAPIST_NAME = 'Марина';

/** Офлайн-клиент (id — минус id связи): терапевт сам отмечает его задания выполненными. */
export const OFFLINE_CLIENT = {
  urlCode: 'ghjkmnpq',
  offline: true,
  name: 'Елена',
  clientAlias: null,
  streak: 0,
  lastActiveDate: null,
  daysSinceActive: null,
  todayIndex: null,
  recentIndexHistory: Array(14).fill(null),
  relationCreatedAt: '2026-08-01T09:00:00.000Z',
  therapyStartDate: null,
  nextSession: null,
  meetingDays: [],
  memo: null,
  schemaIds: [],
};
// В пути сайт адресует клиента кодом карточки (`urlCode`).
const ref = OFFLINE_CLIENT.urlCode;

// Ответы терапевту поверх FIXTURES чистого клиента: роль, список из офлайн-клиента, ручки его
// карточки, «Графические карты» и Справочник без данных. Код клиента в пути сверка заменяет настоящим.
export const CABINET_FIXTURES: Record<string, unknown> = {
  'GET /api/profile': {
    ...(FIXTURES['GET /api/profile'] as object),
    role: 'THERAPIST',
    name: THERAPIST_NAME,
  },
  // Роль и therapistMode ставит одобрение заявки (src/therapy/therapist-request.service.ts).
  'GET /api/user-flags': {
    ...(FIXTURES['GET /api/user-flags'] as object),
    therapistMode: true,
  },
  'POST /api/therapy/therapist-view': { ok: true },
  'GET /api/therapy/clients': [OFFLINE_CLIENT],
  'GET /api/therapy/invites': [],
  'GET /api/therapy/former-clients': { clients: [] }, // former-clients.controller.ts: связь с офлайн-клиентом не кончилась
  'GET /api/therapy/card-claims': [],
  'GET /api/therapy/custom-modes': [],
  'GET /api/therapy/concept-index': { clients: [], titles: [] }, // офлайн-клиент в сводке Справочника не виден; пунктов, заданий и карт нет
  [`GET /api/therapy/mode-maps/${ref}`]: [],
  // «Свободный холст» на экране «нет карт» (useNewMap): пустая карта; тело — BODIES сверки.
  [`POST /api/therapy/mode-maps/${ref}`]: {
    id: 1,
    title: 'Холст 1',
    kind: 'free',
    nodes: [],
    edges: [],
    createdAt: '2026-11-01T09:00:00.000Z',
    updatedAt: '2026-11-01T09:00:00.000Z',
  },
  [`GET /api/therapy/tasks/client/${ref}`]: [],
  [`GET /api/therapy/notes/${ref}`]: { notes: [], total: 0 },
  [`GET /api/therapy/notes/${ref}/work`]: { entries: [] },
  [`GET /api/therapy/conceptualization/${ref}`]: null,
  [`GET /api/therapy/full-concept/${ref}`]: {
    data: {},
    version: null,
    unreadable: false,
  },
  // У офлайн-клиента нет аккаунта: имени, списков и опросника сервер не отдаёт.
  [`GET /api/therapy/client-data/${ref}`]: {
    name: null,
    mySchemaIds: [],
    myModeIds: [],
    ysqCompletedAt: null,
    ysqActiveSchemaIds: [],
    ysqHistory: [],
    childhoodRatings: {},
    ysqRequestPending: false,
  },
  [`GET /api/therapy/client/${ref}/schema-notes`]: [],
  [`GET /api/therapy/client/${ref}/mode-notes`]: [],
  [`GET /api/therapy/client-history/${ref}`]: [],
  [`GET /api/therapy/client/${ref}/diary`]: [],
  [`GET /api/therapy/plan/${ref}`]: [],
  [`GET /api/therapy/path/${ref}`]: { path: null },
  [`GET /api/therapy/guide-marks/${ref}`]: { marks: [] },
};

/** Сессия терапевта с офлайн-клиентом; листы первого входа уже видены. Зовётся до goto. */
export async function asTherapist(
  page: Page,
  api: StubApiHandle,
): Promise<void> {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('therapist_privacy_disclaimer_seen', '1');
      localStorage.setItem('why_seen_v1', '1');
    } catch {
      // about:blank до первой навигации: у документа нет хранилища.
    }
  });
  for (const [key, body] of Object.entries(CABINET_FIXTURES))
    api.overrides.set(key, body);
}

/** Задание в форме UserTask; срок далеко в будущем — статус не зависит от дня прогона. */
export const cabinetTask = (taskId: number, text: string) => ({
  id: taskId,
  assignedBy: 'therapist',
  type: 'custom',
  text,
  targetDays: null,
  needId: null,
  dueDate: '2099-01-10',
  done: null,
  completedAt: null,
  createdAt: '2026-11-01T09:00:00.000Z',
});

/** Вкладка «Задания» карточки офлайн-клиента у терапевта. */
export async function openTherapistTasks(
  page: Page,
  api: StubApiHandle,
  tasks: unknown[],
): Promise<void> {
  await asTherapist(page, api);
  api.overrides.set(`GET /api/therapy/tasks/client/${ref}`, tasks);
  await page.goto(`/cabinet/${OFFLINE_CLIENT.urlCode}/tasks`);
}
