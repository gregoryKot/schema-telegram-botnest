// Экраны автосверки силуэта (skeleton-match.spec.ts). Строка: откуда открыть, что придержать и чем
// готовый экран честно отличается от силуэта. Отличие пишется числом и с причиной, допуск не трогают.
import type { Page } from '@playwright/test';
import type { StubApiHandle } from './stubApi';
import { overviewData, type OverviewKind } from './skeletonOverviewData';
import type { Look } from './skeletonMatch';
import { CLAIM, CLIENTS } from './skeletonSections';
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
  look?: Look;
  /** Отличия по ширинам; нет — силуэт и экран совпадают блок в блок. */
  differs: Partial<Record<390 | 1440, Difference>>;
}

const FIRST_ROW =
  'число плиток до ответа неизвестно: силуэт — первый ряд, остальные дописываются ниже';
const NEW_CLIENT =
  'у нового клиента вместо плиток пустой экран «Первая сессия»: рисунок и кнопка по центру';
const ONLY_PLAN =
  'есть только пункт плана: он стоит на месте первой плитки, соседних нет';

const overview = (
  title: string,
  kind: OverviewKind,
  differs: SkeletonScreen['differs'],
): SkeletonScreen => ({
  name: `«Обзор», ${title}`,
  path: `/cabinet/${OFFLINE_CLIENT.urlCode}`,
  root: '.sks-ov, .tk-ov',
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

const tab = (title: string, slug: string, top: string, empty = false): SkeletonScreen => ({
  name: `«${title}»${empty ? ', пусто' : ''}`,
  path: `/cabinet/${OFFLINE_CLIENT.urlCode}/${slug}`,
  root: '.tk-canvas, .sks-ov, .tk-tab, .tcp-page',
  shell: (page) => page.getByRole('tab', { name: top }).first().waitFor(),
  setup: async (page, api) => {
    await asTherapist(page, api);
    for (const [key, body] of Object.entries(empty ? overviewData('empty') : tabsData()))
      api.overrides.set(key, body);
  },
  step: (path) =>
    /custom-modes|path\/|mode-maps\/|\/plan\/|\/work$/.test(path) ? 2 : path.includes(OFFLINE_CLIENT.urlCode) ? 1 : 0,
  differs: {},
});

const section = (name: string, path: string, root: string, last: RegExp, clients: unknown[], look?: Look): SkeletonScreen => ({
  name, path, root, look,
  shell: async () => {},
  setup: async (page, api) => {
    await asTherapist(page, api);
    api.overrides.set('GET /api/therapy/clients', clients);
    api.overrides.set('GET /api/therapy/card-claims', clients.length ? [CLAIM] : []);
    withFullConcept(api);
  },
  step: (path) => (last.test(path) ? 2 : /profile|user-flags|therapist-view/.test(path) ? 0 : 1),
  differs: {},
});

export const SKELETON_SCREENS: SkeletonScreen[] = [
  section('«Клиенты»', '/cabinet', '.tc-page', /card-claims/, CLIENTS),
  section('«Клиенты», пусто', '/cabinet', '.tc-page', /card-claims/, []),
  section('«Сегодня»', '/cabinet/today', '.tt-page, .sks-wide', /therapy.clients/, CLIENTS),
  section('«Сегодня», пусто', '/cabinet/today', '.tt-page, .sks-wide', /therapy.clients/, []),
  section('«Справочник»', '/cabinet/guide', '.gr-page, .sks-screen', /xxx/, CLIENTS),
  tab('Сессии', 'sessions', 'Сессии'),
  tab('Задания', 'tasks', 'Задания'),
  tab('Концептуализация', 'concept', 'Схемы и план'),
  tab('План', 'plan', 'Схемы и план'),
  tab('Карты', 'maps', 'Схемы и план'),
  tab('Тест', 'schemas', 'Схемы и план'),
  tab('Записи', 'notes', 'Записи'),
  overview('новый клиент', 'empty', {
    390: { gone: 2, added: 1, why: NEW_CLIENT },
    1440: { gone: 3, added: 1, why: NEW_CLIENT },
  }),
  overview('только план', 'plan', {
    390: { gone: 1, why: ONLY_PLAN },
    1440: { gone: 2, why: ONLY_PLAN },
  }),
  overview('обычный', 'usual', {
    390: { added: 3, why: FIRST_ROW },
    1440: { added: 2, why: FIRST_ROW },
  }),
  overview('переполненный', 'full', {
    390: {
      added: 3,
      dy: 26,
      why: `${FIRST_ROW}; запрос в две строки — плитки ниже ровно на строку`,
    },
    1440: { added: 2, why: FIRST_ROW },
  }),
];
