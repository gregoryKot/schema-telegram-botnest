// Состояния кабинета, которых нет в обычных фикстурах, для проверки вида глазами:
// клиент с аккаунтом и тестом, холст с фигурами, переполненные списки с длинными именами.
import type { ClientData } from '../../shared/src/apiTypes';
import type { ModeMapEdge, ModeMapNode } from '../../webapp/src/api.types';
import { CABINET_DATA_FIXTURES } from './cabinetData';
import type { StubApiHandle } from './stubApi';
import { OFFLINE_CLIENT } from './therapistCabinet';

const ref = OFFLINE_CLIENT.urlCode;
const T = '2026-11-01T09:00:00.000Z';
const TODAY = '2026-12-06';
const MANY = 34;

const scores = (shift: number) =>
  [
    'abandonment',
    'mistrust',
    'emotional_deprivation',
    'defectiveness',
    'dependence',
    'subjugation',
    'self_sacrifice',
    'unrelenting_standards',
    'entitlement',
  ].map((id, i) => ({
    id,
    pct5plus: Math.max(0, 70 - i * 8 - shift),
    avg: Math.round(Math.max(1.4, 5.2 - i * 0.4 - shift / 40) * 10) / 10,
    active: i < 4,
  }));

const clientData: ClientData = {
  name: OFFLINE_CLIENT.name,
  mySchemaIds: ['abandonment', 'defectiveness'],
  myModeIds: ['punitive_critic'],
  ysqCompletedAt: T,
  ysqActiveSchemaIds: [
    'abandonment',
    'mistrust',
    'emotional_deprivation',
    'defectiveness',
  ],
  ysqHistory: [
    { id: 2, completedAt: T, scores: scores(0) },
    { id: 1, completedAt: '2026-06-01T09:00:00.000Z', scores: scores(12) },
  ],
  childhoodRatings: {},
};

/** Клиент с аккаунтом и пройденным тестом: «Схемы» с результатами, «Выдать новое» в «Заданиях». */
export function withOnlineClient(api: StubApiHandle): void {
  for (const [k, v] of Object.entries(CABINET_DATA_FIXTURES))
    api.overrides.set(k, v);
  api.overrides.set('GET /api/therapy/clients', [
    { ...OFFLINE_CLIENT, offline: false },
  ]);
  api.overrides.set(`GET /api/therapy/client-data/${ref}`, clientData);
}

const node = (
  id: string,
  type: ModeMapNode['type'],
  x: number,
  y: number,
  data: ModeMapNode['data'],
): ModeMapNode => ({ id, type, position: { x, y }, data });

const nodes: ModeMapNode[] = [
  node('t', 'trigger', 0, 0, { label: 'Начальник повысил голос' }),
  node('c', 'child', 0, 180, {
    label: 'Уязвимый Ребёнок',
    modeId: 'vulnerable_child',
  }),
  node('k', 'critic', 280, 180, {
    label: 'Карающий Критик',
    modeId: 'punitive_critic',
  }),
  node('p', 'coping', 560, 180, {
    label: 'Отстранённый Защитник',
    copingSubtype: 'avoid',
  }),
  node('h', 'healthy', 280, 360, { label: 'Здоровый Взрослый', filled: true }),
  node('b', 'behavior', 560, 0, { label: 'Молчит и уходит' }),
  node('s', 'schema', 280, 0, {
    label: 'Дефективность',
    schemaId: 'defectiveness',
  }),
  node('o', 'origin', 0, 360, { label: 'Ранний опыт: критика дома' }),
  node('n', 'need', 560, 360, { label: 'Принятие', needId: 'attachment' }),
  node('u', 'custom', 840, 180, { label: 'Своя фигура' }),
];
const edges: ModeMapEdge[] = [
  { id: 'e1', source: 't', target: 'c', label: 'запускает' },
  { id: 'e2', source: 'k', target: 'c' },
  { id: 'e3', source: 'c', target: 'p' },
  { id: 'e4', source: 'h', target: 'c' },
];

export function withCanvas(api: StubApiHandle): void {
  const map = {
    id: 1,
    title: 'Ссора на работе',
    kind: 'free',
    nodes,
    edges,
    nodeCount: nodes.length,
    createdAt: T,
    updatedAt: T,
  };
  api.overrides.set(`GET /api/therapy/mode-maps/${ref}`, [map]);
  api.overrides.set('GET /api/therapy/mode-maps/map/1', map);
}

const FIRST = ['Александра', 'Константин', 'Ангелина', 'Владислав'];
const LAST = [
  'Вознесенская-Преображенская',
  'Благовещенский',
  'Рождественская',
  'Добровольский',
];
const longName = (i: number) =>
  `${FIRST[i % 4]} ${LAST[(i + 1) % 4]}, по средам после работы ${i + 1}`;
const long =
  'Разобрали ссору с начальником: включился Карающий Критик, потом Отстранённый Защитник, вечером стало легче и получилось сказать о своём.';
const many = <X>(make: (i: number) => X): X[] =>
  Array.from({ length: MANY }, (_, i) => make(i));

export function withCrowd(api: StubApiHandle): void {
  for (const [k, v] of Object.entries(CABINET_DATA_FIXTURES))
    api.overrides.set(k, v);
  api.overrides.set(
    'GET /api/therapy/clients',
    many((i) => ({
      ...OFFLINE_CLIENT,
      urlCode: i ? `crowd${String(i).padStart(3, '0')}` : ref,
      name: longName(i),
      offline: i % 3 === 0,
      nextSession: i < 12 ? TODAY : null,
      meetingDays: [i % 7],
      schemaIds: ['abandonment', 'defectiveness', 'mistrust'],
    })),
  );
  api.overrides.set(
    `GET /api/therapy/tasks/client/${ref}`,
    many((i) => ({
      id: i + 1,
      assignedBy: 'therapist',
      type: 'custom',
      text: `${i + 1}. ${long}`,
      targetDays: null,
      needId: null,
      dueDate: '2099-01-10',
      done: null,
      completedAt: null,
      catalogId: null,
      createdAt: T,
    })),
  );
  api.overrides.set(`GET /api/therapy/notes/${ref}`, {
    notes: many((i) => ({
      id: i + 1,
      date: '2026-11-01',
      text: long,
      work: [],
      planItemIds: [],
      createdAt: T,
    })),
    total: MANY,
  });
}
