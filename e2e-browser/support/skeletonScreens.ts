// Экраны автосверки силуэта (skeleton-match.spec.ts). Строка: откуда открыть, что придержать и чем
// готовый экран честно отличается от силуэта. Отличие пишется числом и с причиной, допуск не трогают.
import type { Page } from '@playwright/test';
import type { StubApiHandle } from './stubApi';
import { overviewData, type OverviewKind } from './skeletonOverviewData';
import { CALM, CLAIM, CLIENTS } from './skeletonSections';
import { withFullConcept } from './fullConceptData';
import { tabsData } from './skeletonTabsData';
import { asTherapist, OFFLINE_CLIENT } from './therapistCabinet';

export interface Difference {
  /** Плиток силуэта, которым нет пары. */
  gone?: number;
  /** Плиток, которые дописались. */
  added?: number;
  /** На сколько ниже встали все плитки, px. */
  dy?: number;
  why: string;
}
export interface SkeletonScreen {
  name: string;
  path: string;
  /** Содержимое экрана — и силуэт, и готовое. */
  root: string;
  /** Видно, когда шапка уже настоящая, а содержимое ещё силуэт. */
  shell: (page: Page) => Promise<void>;
  setup: (page: Page, api: StubApiHandle) => Promise<void>;
  /** 0 — вход и списки, 1 — данные экрана, 2 — данные, которые приходят последними. */
  step: (path: string) => number;
  /** Путь до экрана без своего адреса: данные страницы под ним уже пришли. */
  enter?: (page: Page) => Promise<void>;
  /** Второй вход: форма экрана уже в памяти (shapeMemory.ts), силуэт обязан совпасть блок в блок. */
  again?: boolean;
  /** Ряды плиток доходят до правого края («Обзор»); у списков последний ряд бывает неполным. */
  filled?: boolean;
  /** Отличия по ширинам; нет — силуэт и экран совпадают блок в блок. */
  differs: Partial<Record<390 | 1440, Difference>>;
}

const FIRST_ROW =
  'число плиток до ответа неизвестно: силуэт — первый ряд, остальные дописываются ниже';
const NEW_CLIENT =
  'у нового клиента вместо плиток пустой экран «Первая сессия»: рисунок и кнопка по центру';
const OPEN_QUESTION =
  'какой вопрос откроется, до ответа неизвестно: его ответы (чипы, поля) — внутри строк силуэта';
const ROWS = 'первый вход: сколько строк и какой высоты, до ответа неизвестно';
const FIRST_ENTRY =
  'первый вход: сколько клиентов и встреч, до ответа неизвестно';
const EMPTY_ENTRY =
  'первый вход нового терапевта: что клиентов нет, до ответа неизвестно';

const onBoth = (d: Difference) => ({ 390: d, 1440: d });

const overview = (
  title: string,
  kind: OverviewKind,
  differs: SkeletonScreen['differs'],
): SkeletonScreen => ({
  name: `«Обзор», ${title}`,
  path: `/cabinet/${OFFLINE_CLIENT.urlCode}`,
  root: '.sks-ov, .sks-ov-ghost, .tk-ov',
  filled: kind !== 'empty',
  shell: (page) => page.getByRole('tab', { name: 'Обзор' }).first().waitFor(),
  setup: async (page, api) => {
    await asTherapist(page, api);
    for (const [key, body] of Object.entries(overviewData(kind)))
      api.overrides.set(key, body);
  },
  step: (path) =>
    path.includes('/therapy/plan/')
      ? 2
      : path.includes(OFFLINE_CLIENT.urlCode)
        ? 1
        : 0,
  differs,
});

const tab = (
  title: string,
  slug: string,
  top: string,
  empty = false,
  differs: SkeletonScreen['differs'] = {},
): SkeletonScreen => ({
  name: `«${title}»${empty ? ', пусто' : ''}`,
  path: `/cabinet/${OFFLINE_CLIENT.urlCode}/${slug}`,
  root: '.tk-canvas, .sks-ov, .sks-ov-ghost, .tk-tab, .tcp-page',
  shell: (page) => page.getByRole('tab', { name: top }).first().waitFor(),
  setup: async (page, api) => {
    await asTherapist(page, api);
    withFullConcept(api);
    for (const [key, body] of Object.entries(
      empty ? overviewData('empty') : tabsData(),
    ))
      api.overrides.set(key, body);
  },
  step: (path) =>
    /custom-modes|path\/|mode-maps\/|\/plan\/|\/work$/.test(path)
      ? 2
      : path.includes(OFFLINE_CLIENT.urlCode)
        ? 1
        : 0,
  differs,
});

const section = (
  name: string,
  path: string,
  root: string,
  last: RegExp,
  clients: unknown[],
  claims: unknown[] = [],
  differs: SkeletonScreen['differs'] = {},
): SkeletonScreen => ({
  name,
  path,
  root,
  shell: async () => {},
  setup: async (page, api) => {
    await asTherapist(page, api);
    api.overrides.set('GET /api/therapy/clients', clients);
    api.overrides.set('GET /api/therapy/card-claims', claims);
    withFullConcept(api);
  },
  step: (path) =>
    last.test(path)
      ? 2
      : /profile|user-flags|therapist-view/.test(path)
        ? 0
        : 1,
  differs,
});

/** Тот же экран второй раз: силуэт — по памяти формы, отличий нет. */
const again = (screen: SkeletonScreen): SkeletonScreen => ({
  ...screen,
  name: `${screen.name}, второй вход`,
  again: true,
  differs: {},
});

/** Первый вход на вкладку: что честно неизвестно до ответа. */
const UNKNOWN: Record<string, SkeletonScreen['differs']> = {
  sessions: { 390: { gone: 3, added: 3, why: ROWS } },
  tasks: {
    390: { gone: 4, added: 5, why: ROWS },
    1440: { added: 1, why: ROWS },
  },
  schemas: onBoth({ added: 2, why: ROWS }),
};

const TABS = [
  ['Сессии', 'sessions', 'Сессии'],
  ['Задания', 'tasks', 'Задания'],
  ['Концептуализация', 'concept', 'Схемы и план'],
  ['План', 'plan', 'Схемы и план'],
  ['Карты', 'maps', 'Схемы и план'],
  ['Тест', 'schemas', 'Схемы и план'],
  ['Записи', 'notes', 'Записи'],
] as const;

const CLIENT_LIST = section(
  '«Клиенты»',
  '/cabinet',
  '.tc-page',
  /card-claims/,
  CALM,
  [],
  onBoth({ added: 2, why: FIRST_ENTRY }),
);
const NO_CLIENTS = section(
  '«Клиенты», пусто',
  '/cabinet',
  '.tc-page',
  /card-claims/,
  [],
  [],
  onBoth({ gone: 9, added: 5, why: EMPTY_ENTRY }),
);
const TODAY = section(
  '«Сегодня»',
  '/cabinet/today',
  '.tt-page, .sks-wide',
  /therapy.clients/,
  CLIENTS,
  [],
  onBoth({ added: 2, why: FIRST_ENTRY }),
);
const NO_TODAY = section(
  '«Сегодня», пусто',
  '/cabinet/today',
  '.tt-page, .sks-wide',
  /therapy.clients/,
  [],
  [],
  onBoth({ gone: 5, added: 2, why: EMPTY_ENTRY }),
);

export const SKELETON_SCREENS: SkeletonScreen[] = [
  CLIENT_LIST,
  again(
    section(
      '«Клиенты» с плашкой сверки',
      '/cabinet',
      '.tc-page',
      /card-claims/,
      CLIENTS,
      [CLAIM],
    ),
  ),
  NO_CLIENTS,
  again(NO_CLIENTS),
  TODAY,
  again(TODAY),
  NO_TODAY,
  again(NO_TODAY),
  section(
    '«Справочник»',
    '/cabinet/guide',
    '.gr-page, .sks-page',
    /xxx/,
    CLIENTS,
  ),
  ...TABS.map(([title, slug, top]) =>
    tab(title, slug, top, false, UNKNOWN[slug]),
  ),
  // Те, у кого первый вход отличается, во второй раз совпадают блок в блок.
  ...TABS.filter(([, slug]) => slug in UNKNOWN).map(([title, slug, top]) =>
    again(tab(title, slug, top)),
  ),
  ...TABS.map(([title, slug, top]) => again(tab(title, slug, top, true))),
  {
    ...tab('Концептуализация', 'concept', 'Схемы и план'),
    name: '«Полная концептуализация»',
    root: '.fc',
    enter: (page) =>
      page.getByRole('button', { name: 'Полная концептуализация' }).click(),
    step: (path) => (path.includes('full-concept') ? 2 : 0),
    differs: { 1440: { added: 25, why: OPEN_QUESTION } },
  },
  overview('новый клиент', 'empty', {
    390: { gone: 2, added: 2, why: NEW_CLIENT },
    1440: { gone: 3, added: 2, why: NEW_CLIENT },
  }),
  overview('обычный', 'usual', {
    390: { added: 3, why: FIRST_ROW },
    1440: { added: 2, why: FIRST_ROW },
  }),
  ...(
    [
      ['новый клиент', 'empty'],
      ['только план', 'plan'],
      ['переполненный', 'full'],
    ] as const
  ).map(([title, kind]) => again(overview(title, kind, {}))),
];
