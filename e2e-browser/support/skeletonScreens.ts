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

const FIRST =
  'первый вход: что на экране, до ответа неизвестно — одна тихая плитка, содержимое вместо неё';
/** Первый вход: плитка уходит, `added` — сколько крупных блоков пришло; у двух чисел — телефон и компьютер. */
const first = (phone: number, desk = phone): SkeletonScreen['differs'] => ({
  390: { gone: 1, added: phone, why: FIRST },
  1440: { gone: 1, added: desk, why: FIRST },
});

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
  first(10, 11),
);
const CLAIMED = section(
  '«Клиенты» с плашкой сверки',
  '/cabinet',
  '.tc-page',
  /card-claims/,
  CLIENTS,
  [CLAIM],
  first(7, 12),
);
const NO_CLIENTS = section(
  '«Клиенты», пусто',
  '/cabinet',
  '.tc-page',
  /card-claims/,
  [],
  [],
  first(5),
);
const TODAY = section(
  '«Сегодня»',
  '/cabinet/today',
  '.tt-page, .sks-wide',
  /therapy.clients/,
  CLIENTS,
  [],
  first(5, 7),
);
const NO_TODAY = section(
  '«Сегодня», пусто',
  '/cabinet/today',
  '.tt-page, .sks-wide',
  /therapy.clients/,
  [],
  [],
  first(2),
);
const FULL: SkeletonScreen = {
  ...tab('Концептуализация', 'concept', 'Схемы и план'),
  name: '«Полная концептуализация»',
  root: '.fc',
  enter: (page) =>
    page.getByRole('button', { name: 'Полная концептуализация' }).click(),
  step: (path) => (path.includes('full-concept') ? 2 : 0),
  // На телефоне открывается оглавление: оно известно заранее.
  differs: { 1440: first(23)[1440] },
};

/** Что открывается на вкладке впервые: телефон, компьютер. */
const TAB_FIRST: Record<string, SkeletonScreen['differs']> = {
  sessions: first(3),
  tasks: first(6, 10),
  concept: first(4, 6),
  plan: first(1),
  maps: { 390: first(1)[390] },
  schemas: first(3, 6),
  notes: first(0),
};

/** Экран впервые и второй раз. */
const both = (screen: SkeletonScreen) => [screen, again(screen)];

export const SKELETON_SCREENS: SkeletonScreen[] = [
  ...[CLIENT_LIST, CLAIMED, NO_CLIENTS, TODAY, NO_TODAY, FULL].flatMap(both),
  section(
    '«Справочник»',
    '/cabinet/guide',
    '.gr-page, .sks-page',
    /xxx/,
    CLIENTS,
  ),
  ...TABS.flatMap(([title, slug, top]) =>
    both(tab(title, slug, top, false, TAB_FIRST[slug])),
  ),
  ...TABS.map(([title, slug, top]) => again(tab(title, slug, top, true))),
  ...(
    [
      ['новый клиент', 'empty', first(2)],
      ['только план', 'plan', first(1)],
      ['обычный', 'usual', first(5)],
      ['переполненный', 'full', first(4, 5)],
    ] as const
  ).flatMap(([title, kind, differs]) => both(overview(title, kind, differs))),
];
