// @vitest-environment jsdom
// Шапка вкладки «Концептуализация» (#879): статус сохранения, кнопки «Схема» и «Главное»;
// остальное в меню «⋯». Заголовка у вкладки нет (#906): имя уже во вкладке шапки карточки.
// Сверка с YSQ и история версий — свёрнутые раскрывашки под содержанием (общий ds-fold). Поверх НАСТОЯЩЕГО
// useClientDetail, мок только сети.
import { useEffect, useRef } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

vi.mock('../../api', () => ({
  api: {
    getGuideMarks: () => Promise.resolve({ marks: [] }),
    getTherapyTasksForClient: vi.fn(),
    getTherapistNotes: vi.fn(),
    getConceptualization: vi.fn(),
    getTherapyClientData: vi.fn(),
    getClientSchemaNotes: vi.fn(),
    getClientModeNotes: vi.fn(),
    getTherapyClientHistory: vi.fn(),
    getClientDiary: vi.fn(),
    saveConceptualization: vi.fn(),
    trackEvent: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
import { api } from '../../api';
import { ClientConceptTab } from './ClientConceptTab';
import { useClientDetail } from './useClientDetail';
import { ysqFoldTitle } from './concept/conceptHeadText';
import { DESKTOP_MEDIA } from '../../utils/phoneLayout';

const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

const CLIENT = {
  telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна', clientAlias: null, streak: 0, lastActiveDate: null,
  todayIndex: null, recentIndexHistory: [], relationCreatedAt: '2026-01-01',
  therapyStartDate: null, nextSession: null, meetingDays: [], schemaIds: [],
};
const VERSION = {
  savedAt: '2026-07-01T00:00:00.000Z', schemaIds: ['failure'], modeIds: [],
  earlyExperience: 'старая версия', unmetNeeds: null, triggers: null, copingStyles: null,
  goals: null, currentProblems: null, modeTransitions: null,
};
const concept = (patch: Record<string, unknown> = {}) => ({
  id: 1, therapistId: 1, clientId: 7,
  schemaIds: ['failure'], modeIds: ['punitive_critic'],
  earlyExperience: null, unmetNeeds: null, triggers: null, copingStyles: null,
  goals: null, currentProblems: null, modeTransitions: null,
  modeLinks: [{ modeId: 'punitive_critic', alias: 'Судья', schemaIds: ['failure'], needIds: ['limits'], origin: '', manifest: '', strategy: '' }],
  schemaLinks: [], modeMapNodes: [], modeMapEdges: [],
  history: [VERSION, VERSION],
  updatedAt: '2026-10-01T00:00:00.000Z',
  ...patch,
});

function Harness() {
  const detail = useClientDetail({ switchView: () => {}, setClients: () => {} });
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    void detail.openClient(CLIENT as never);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!detail.selectedClient || detail.tabLoading) return <div>загрузка</div>;
  return <ClientConceptTab detail={detail} onOpenCanvas={() => {}} />;
}

async function openTab(server: unknown = concept(), ysq: string[] = ['failure', 'abandonment', 'defectiveness']) {
  mockApi.getConceptualization.mockResolvedValue(server);
  mockApi.getTherapyClientData.mockResolvedValue({ ysqActiveSchemaIds: ysq, mySchemaIds: [] });
  render(<MemoryRouter><Harness /></MemoryRouter>);
  await screen.findByRole('button', { name: 'Ещё действия' });
}

const more = () => screen.getByRole('button', { name: 'Ещё действия' });
const openMore = () => fireEvent.click(more());
const menu = () => screen.queryByRole('menu', { name: 'Ещё действия' });
const root = () => more().closest('.page-inner-wide')!;

beforeEach(() => {
  vi.clearAllMocks();
  mockApi.getTherapyTasksForClient.mockResolvedValue([]);
  mockApi.getTherapistNotes.mockResolvedValue({ notes: [], total: 0 });
  mockApi.getClientSchemaNotes.mockResolvedValue([]);
  mockApi.getClientModeNotes.mockResolvedValue([]);
  mockApi.getTherapyClientHistory.mockResolvedValue([]);
  mockApi.getClientDiary.mockResolvedValue([]);
  mockApi.saveConceptualization.mockImplementation(async (_id: number, body: Record<string, unknown>) => concept(body));
});
afterEach(() => cleanup());

// Название пункта — первая строка; под ней может стоять подсказка.
const itemLabel = (b: HTMLElement) => b.querySelector('.tcp-menu-text')!.firstElementChild!.textContent;

describe('шапка: меню «⋯»', () => {
  it('до открытия второстепенных кнопок в документе нет; кнопка меню подписана и объявляет меню', async () => {
    await openTab();
    for (const name of [/Экспорт/, /Скачать картинкой/, /холсте/]) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
    expect(more().getAttribute('aria-haspopup')).toBe('menu');
    expect(more().getAttribute('aria-expanded')).toBe('false');
    expect(menu()).toBeNull();
  });

  it('меню — экспорт, сверка и история; картинки, экрана и холста в нём нет; выбор закрывает меню', async () => {
    await openTab();
    openMore();
    expect(more().getAttribute('aria-expanded')).toBe('true');
    const items = within(menu()!).getAllByRole('menuitem').map(itemLabel);
    expect(items).toEqual(['Схема случая', 'Главное на весь экран', 'Заполнить по вопросам', 'Экспорт текстом', 'Сверка с тестом на схемы · 2 не в концептуализации', 'История версий · 2']);
    // слева у каждого пункта — иконка-SVG (не глиф в подписи), для ридера скрыта
    for (const it of within(menu()!).getAllByRole('menuitem')) expect(it.firstElementChild!.matches('svg[aria-hidden="true"]')).toBe(true);
    expect(within(menu()!).queryAllByTitle(/./)).toEqual([]);
    fireEvent.click(within(menu()!).getByRole('menuitem', { name: /История версий/ }));
    expect(menu()).toBeNull();
  });

  // QA 2026-11: на пустом концепте экспорт молча ничего не делал.
  it('пустой концепт — «Экспорт текстом» недоступен, причина строкой под названием', async () => {
    await openTab(null);
    openMore();
    const item = within(menu()!).getByRole('menuitem', { name: /Экспорт текстом/ }) as HTMLButtonElement;
    expect(item.disabled).toBe(true);
    expect(item.textContent).toContain('В концепте пока пусто — экспортировать нечего');
  });

  it('«Экспорт текстом» зовёт прежний экспорт: текст в буфере, под шапкой «Текст скопирован»', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true, writable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true, writable: true });
    await openTab();
    openMore();
    fireEvent.click(screen.getByRole('menuitem', { name: /Экспорт текстом/ }));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(writeText.mock.calls[0][0]).toContain('Карающий Критик («Судья»)');
    expect((await screen.findByText('Текст скопирован')).getAttribute('role')).toBe('status');
  });

  it('Escape закрывает меню, фокус возвращается кнопке', async () => {
    await openTab();
    openMore();
    expect(menu()).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(more());
    // лист при этом не открылся — Escape ушёл только меню
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('клик мимо меню закрывает его', async () => {
    await openTab();
    openMore();
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
    expect(menu()).toBeNull();
  });
});

const extra = (name: string) => {
  openMore();
  fireEvent.click(within(menu()!).getByRole('menuitem', { name }));
};

describe('сверка и история — панели из меню «Ещё действия»', () => {
  it('под вкладкой их нет, пока не выбран пункт; пункт открывает панель с «Закрыть», повторный — другую', async () => {
    await openTab();
    expect(screen.queryByText('+ добавить')).toBeNull();
    expect(screen.queryByText('Версия 2')).toBeNull();

    extra('Сверка с тестом на схемы · 2 не в концептуализации');
    expect(screen.getByRole('region', { name: /Сверка с тестом на схемы/ })).toBeTruthy();
    expect(screen.getAllByText('+ добавить')).toHaveLength(2);
    expect(screen.getByText('Покинутость / Нестабильность')).toBeTruthy();

    extra('История версий · 2');
    expect(screen.getByText('Версия 2')).toBeTruthy();
    expect(screen.queryByRole('region', { name: /Сверка с тестом на схемы/ })).toBeNull();

    fireEvent.click(within(screen.getByRole('region', { name: 'История версий · 2' })).getByRole('button', { name: 'Закрыть' }));
    expect(screen.queryByText('Версия 2')).toBeNull();
  });

  it('все схемы теста уже в концептуализации — «всё учтено»; теста и версий нет — пунктов нет', async () => {
    await openTab(concept(), ['failure']);
    openMore();
    expect(within(menu()!).getByRole('menuitem', { name: 'Сверка с тестом на схемы · всё учтено' })).toBeTruthy();
    cleanup();
    await openTab(concept({ history: [] }), []);
    openMore();
    expect(within(menu()!).queryByRole('menuitem', { name: /Сверка с тестом на схемы/ })).toBeNull();
    expect(within(menu()!).queryByRole('menuitem', { name: /История версий/ })).toBeNull();
  });

  it('ysqFoldTitle: число не учтённых или «всё учтено»', () => {
    expect(ysqFoldTitle(3)).toBe('Сверка с тестом на схемы · 3 не в концептуализации');
    expect(ysqFoldTitle(0)).toBe('Сверка с тестом на схемы · всё учтено');
  });
});

describe('шапка: «Схема случая» в меню', () => {
  it('кнопки «Схема» в шапке нет; «Схема случая» — пункт меню «⋯», открывает диалог; без клика листа нет', async () => {
    await openTab();
    expect(screen.queryByRole('button', { name: 'Схема' })).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(more());
    fireEvent.click(screen.getByRole('menuitem', { name: /Схема случая/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('внутренних вкладок нет: разделы бланка стоят на одном экране', async () => {
    await openTab();
    expect(screen.queryByRole('tablist', { name: 'Разделы концептуализации' })).toBeNull();
    const names = ['Запрос', 'Ранний опыт', 'Схемы', 'Триггеры', 'Режимы', 'Цель'];
    for (const n of names) expect(screen.queryByRole('region', { name: n }) ?? screen.queryByRole('button', { name: `Добавить: ${n}` }), n).toBeTruthy();
  });
});

// Шапка вкладки — одна тихая строка (вариант «Один акцент», 2026-12): заголовка «Концептуализация» нет — он во вкладках
// карточки. Верхний отступ — общий токен --tk-tab-top у всех вкладок карточки (cabinet.css), а не своё число.
/** Заголовок компьютерного блока для RegExp: скобки DESKTOP_MEDIA экранированы. */
const DESK = `@media ${DESKTOP_MEDIA.replace(/[()]/g, '\\$&')}`;
describe('шапка: тихая строка', () => {
  it('без заголовка и подписи; меню — «⋯» без слова; отступ вкладки — tcp-page', async () => {
    await openTab();
    expect(root().querySelector('h2')).toBeNull();
    expect(root().textContent).not.toContain('одна карта случая');
    expect(more().classList.contains('ds-btn--icon')).toBe(true);
    expect(more().textContent?.trim()).toBe('⋯');
    expect(root().classList.contains('tcp-page')).toBe(true);
    const css = readFileSync(join(__dirname, '../../styles/concept-graph.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).not.toMatch(/\.tcp-page \{[^}]*padding-top/);
    const card = readFileSync(join(__dirname, '../../styles/cabinet.css'), 'utf8');
    expect(card).toMatch(/\.tk-tabs-body > \.page-inner-wide \{ padding-top: var\(--tk-tab-top\); \}/);
    // раскрывашка «Как читать схему» на компьютере — по содержимому, не полоса
    expect(css).toMatch(new RegExp(`${DESK} \\{\\s*\\.tcp-graph \\[data-export-skip\\] > \\.ds-fold \\{ width: fit-content`));
  });

  it('пустую концептуализацию показывать нечего: «Показать» нет; уже показанную можно скрыть', async () => {
    await openTab(null);
    expect(screen.queryByRole('button', { name: 'Показать' })).toBeNull();
    cleanup();
    await openTab(concept({ schemaIds: [], modeIds: [], modeLinks: [], sharedWithClientAt: '2026-10-01T00:00:00.000Z' }));
    expect(screen.getByRole('button', { name: 'Скрыть' })).toBeTruthy();
    cleanup();
    await openTab();
    expect(screen.getByRole('button', { name: 'Показать' })).toBeTruthy();
  });

  it('порядок в DOM = видимому: сохранение и показ клиенту слева, «⋯» справа', async () => {
    await openTab();
    const line = root().querySelector('.tcp-status-line')!;
    expect(Array.from(line.children).map((k) => k.className)).toEqual(['tcp-status-info', 'tcp-head-actions']);
    expect(line.firstElementChild!.firstElementChild!.matches('.tcp-status-saved')).toBe(true);
    expect(Array.from(line.lastElementChild!.children).map((k) => k.textContent)).toEqual(['⋯']);
  });
});
