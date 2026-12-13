// Карточка офлайн-клиента с данными (e2e-browser/focus-gap.spec.ts): задание, запись сессии,
// пункт плана и схема случая — то, что терапевт заводит сам и что сервер отдаёт офлайн-клиенту.
// Каждую ручку сверяет с сервером test/browser-stub-contract.e2e-spec.ts: там те же записи
// заводятся настоящими ручками (CABINET_DATA_SEED), меняющиеся поля сравниваются по типу.
import type { TherapistNotesPage } from '../../shared/src/therapy/notesPage';
import type { PlanItem } from '../../shared/src/therapy/plan/planItem';
import type { UserTask } from '../../shared/src/apiTypes';
import type { ClientConceptualization } from '../../webapp/src/api.types';
import { CABINET_FIXTURES, OFFLINE_CLIENT } from './therapistCabinet';

const id = OFFLINE_CLIENT.telegramId;
const ref = OFFLINE_CLIENT.urlCode; // адрес клиента в пути — код карточки (Т8)
const T = '2026-11-01T09:00:00.000Z';

export const DATA_TASK_TEXT = 'Записать три ситуации, где включается Критик';
export const DATA_NOTE_TEXT =
  'Разобрали ссору с начальником: включился Карающий Критик.';
export const DATA_PLAN_TEXT = 'Заметить Карающего Критика между сессиями';

/** Тела настоящих ручек, которыми сверка заводит те же записи (ключ — ручка чтения;
 *  `c` — номер офлайн-клиента, который выдала база). */
export const CABINET_DATA_SEED: Record<
  string,
  (c: string) => { path: string; body: object }
> = {
  [`GET /api/therapy/tasks/client/${ref}`]: (c) => ({
    path: '/api/therapy/tasks',
    body: {
      clientId: c,
      type: 'custom',
      text: DATA_TASK_TEXT,
      dueDate: '2099-01-10',
    },
  }),
  [`GET /api/therapy/notes/${ref}`]: (c) => ({
    path: `/api/therapy/notes/${c}`,
    body: {
      date: '2026-11-01',
      text: DATA_NOTE_TEXT,
      work: [],
      planItemIds: [],
    },
  }),
  [`GET /api/therapy/notes/${ref}/plan-work`]: (c) => ({
    path: `/api/therapy/notes/${c}`,
    body: {
      date: '2026-11-01',
      text: DATA_NOTE_TEXT,
      work: [],
      planItemIds: [],
    },
  }),
  [`GET /api/therapy/plan/${ref}`]: (c) => ({
    path: '/api/therapy/plan',
    body: { clientIds: [c], rubric: 'between', text: DATA_PLAN_TEXT },
  }),
  [`GET /api/therapy/conceptualization/${ref}`]: (c) => ({
    path: `/api/therapy/conceptualization/${c}`,
    body: { schemaIds: ['defectiveness'], modeIds: ['punitive_critic'] },
  }),
};

const db = 'id строки: его выдаёт база';
const at = 'время записи';
const pair = 'номера терапевта и клиента кейса: свои у каждой ручки';
/** Поля, которые сверка сравнивает по типу (путь: `*` — элемент массива). */
export const CABINET_DATA_VOLATILE: Record<string, Record<string, string>> = {
  [`GET /api/therapy/tasks/client/${ref}`]: {
    '*.id': db,
    '*.userId': pair,
    '*.assignedBy': pair,
    '*.createdAt': at,
  },
  [`GET /api/therapy/notes/${ref}`]: {
    'notes.*.id': db,
    'notes.*.therapistId': pair,
    'notes.*.clientId': pair,
    'notes.*.createdAt': at,
  },
  [`GET /api/therapy/plan/${ref}`]: {
    '*.id': db,
    '*.clientId': pair,
    '*.createdAt': at,
    '*.updatedAt': at,
  },
  [`GET /api/therapy/conceptualization/${ref}`]: {
    id: db,
    therapistId: pair,
    clientId: pair,
    updatedAt: at,
  },
};

// activatedPlanItemIds сервер отдаёт, а сайт не читает: в типе TherapistNote поля нет.
const notes: TherapistNotesPage = {
  notes: [
    {
      id: 1,
      therapistId: 2,
      clientId: id,
      date: '2026-11-01',
      text: DATA_NOTE_TEXT,
      work: [],
      planItemIds: [],
      createdAt: T,
      ...{ activatedPlanItemIds: [] },
    },
  ],
  total: 1,
};

const plan: PlanItem[] = [
  {
    id: 1,
    clientId: String(id),
    rubric: 'between',
    text: DATA_PLAN_TEXT,
    status: 'planned',
    position: 0,
    sourceAddress: null,
    source: null,
    taskId: null,
    taskDone: null,
    phaseId: null,
    createdAt: T,
    updatedAt: T,
  },
];

const concept: ClientConceptualization = {
  id: 1,
  therapistId: 2,
  clientId: id,
  schemaIds: ['defectiveness'],
  modeIds: ['punitive_critic'],
  concernIds: [],
  earlyExperience: null,
  unmetNeeds: null,
  triggers: null,
  copingStyles: null,
  goals: null,
  currentProblems: null,
  modeTransitions: null,
  modeLinks: [],
  schemaLinks: [],
  needLinks: [],
  history: [],
  sharedWithClientAt: null,
  unreadable: [],
  modeMapNodes: [],
  modeMapEdges: [],
  updatedAt: T,
};

/** Ответы терапевту поверх CABINET_FIXTURES: те же ручки, но у клиента есть записи. */
export const CABINET_DATA_FIXTURES: Record<string, unknown> = {
  [`GET /api/therapy/tasks/client/${ref}`]: [
    {
      id: 1,
      userId: id,
      assignedBy: 2,
      type: 'custom',
      text: DATA_TASK_TEXT,
      targetDays: null,
      needId: null,
      dueDate: '2099-01-10',
      done: null,
      completedAt: null,
      catalogId: null,
      createdAt: T,
    } satisfies UserTask,
  ],
  [`GET /api/therapy/notes/${ref}`]: notes,
  // Записи без отмеченных пунктов плана сервер в «над чем работали» не отдаёт.
  [`GET /api/therapy/notes/${ref}/plan-work`]: { entries: [] },
  [`GET /api/therapy/plan/${ref}`]: plan,
  [`GET /api/therapy/conceptualization/${ref}`]: concept,
};

/** Все ручки карточки: пустые из CABINET_FIXTURES, поверх — с данными. */
export const cabinetWithData = (): Record<string, unknown> => ({
  ...CABINET_FIXTURES,
  ...CABINET_DATA_FIXTURES,
});
