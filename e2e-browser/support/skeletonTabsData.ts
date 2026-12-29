// Обычный клиент со всеми вкладками для сверки силуэтов: ответы поверх overviewData('usual').
import type { UserTask, YsqHistoryEntry } from '../../shared/src/apiTypes';
import type { PlanItem } from '../../shared/src/therapy/plan/planItem';
import type { TherapyPath } from '../../shared/src/therapy/path/pathModel';
import type { ModeMapFull } from '../../webapp/src/api.types';
import { overviewData } from './skeletonOverviewData';
import { CABINET_FIXTURES, OFFLINE_CLIENT } from './therapistCabinet';

const ref = OFFLINE_CLIENT.urlCode;
const T = '2026-12-01T09:00:00.000Z';

const phase = (id: number, name: string, startedAt: string | null) => ({
  id,
  position: id,
  name,
  goal: 'Понять, откуда страх остаться одной',
  weeks: 6,
  templatePhaseId: null,
  startedAt,
  endedAt: null,
  criteriaDone: [],
  note: null,
});
const path: TherapyPath = {
  id: 1,
  startDate: '2026-12-01',
  templateId: null,
  shownToClient: false,
  phases: [
    phase(1, 'Знакомство', '2026-12-01'),
    phase(2, 'Работа с режимами', null),
    phase(3, 'Опора на себя', null),
  ],
  createdAt: T,
  updatedAt: T,
  replaceable: false,
};

const SCORES = [
  ['abandonment', 80],
  ['defectiveness', 64],
  ['subjugation', 52],
  ['emotional_deprivation', 40],
  ['mistrust', 24],
  ['failure', 20],
] as const;
const ysq = (id: number, completedAt: string): YsqHistoryEntry => ({
  id,
  completedAt,
  scores: SCORES.map(([key, pct5plus]) => ({ id: key, pct5plus, avg: 4 })),
});

const node = (id: string, type: string, x: number, y: number, label: string) =>
  ({
    id,
    type,
    position: { x, y },
    data: { label },
  }) as ModeMapFull['nodes'][0];
const map = {
  id: 1,
  title: 'Ссора вечером',
  kind: 'problem',
  createdAt: T,
  updatedAt: T,
} as const;
const mapFull = {
  ...map,
  nodes: [
    node('a', 'child', 0, 0, 'Уязвимый Ребёнок'),
    node('b', 'punitive', 420, 0, 'Карающий Критик'),
    node('c', 'healthy', 200, 320, 'Здоровый Взрослый'),
  ],
  edges: [],
} as unknown as ModeMapFull;

/** Ответы карточки обычного клиента: каждая вкладка с данными. */
export function tabsData(): Record<string, unknown> {
  const out = overviewData('usual');
  const planKey = `GET /api/therapy/plan/${ref}`;
  const [item] = out[planKey] as PlanItem[];
  out[planKey] = [
    { ...item, id: 1, phaseId: 1 },
    { ...item, id: 2, phaseId: 1, status: 'planned', position: 1 },
  ] satisfies PlanItem[];
  const tasksKey = `GET /api/therapy/tasks/client/${ref}`;
  out[tasksKey] = (out[tasksKey] as UserTask[]).map((t) => ({
    ...t,
    createdAt: T,
  }));
  const notesKey = `GET /api/therapy/notes/${ref}`;
  const page = out[notesKey] as { notes: { id: number }[]; total: number };
  out[notesKey] = {
    notes: ['2026-12-21', '2026-12-14', '2026-12-07'].map((date, i) => ({
      ...page.notes[0],
      id: i + 1,
      date,
      createdAt: `${date}T10:00:00.000Z`,
    })),
    total: 3,
  };
  const dataKey = `GET /api/therapy/client-data/${ref}`;
  const conceptKey = `GET /api/therapy/conceptualization/${ref}`;
  return {
    ...out,
    [conceptKey]: {
      ...(out[conceptKey] as object),
      schemaIds: ['abandonment', 'defectiveness'],
      goals: 'Говорить о своём и не ждать ответа весь вечер',
      triggers: 'Партнёр не отвечает на сообщение',
      earlyExperience: 'Отец ушёл, когда ей было шесть',
      unmetNeeds: 'Надёжность и принятие',
    },
    [`GET /api/therapy/path/${ref}`]: { path },
    [dataKey]: {
      ...(CABINET_FIXTURES[dataKey] as object),
      name: 'Елена',
      mySchemaIds: ['abandonment'],
      ysqCompletedAt: '2026-12-10T10:00:00.000Z',
      ysqActiveSchemaIds: ['abandonment', 'defectiveness'],
      ysqHistory: [
        ysq(2, '2026-12-10T10:00:00.000Z'),
        ysq(1, '2026-09-10T10:00:00.000Z'),
      ],
    },
    [`GET /api/therapy/client/${ref}/diary`]: [
      { type: 'gratitude', date: '2026-12-26', excerpt: 'Удалось уснуть' },
      { type: 'gratitude', date: '2026-12-24', excerpt: 'Позвонила сестра' },
    ],
    [`GET /api/therapy/mode-maps/${ref}`]: [{ ...map, nodeCount: 3 }],
    'GET /api/therapy/mode-maps/map/1': mapFull,
  };
}
