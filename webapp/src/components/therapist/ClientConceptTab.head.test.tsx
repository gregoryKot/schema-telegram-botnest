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
import { PHONE_MEDIA, DESKTOP_MEDIA } from '../../utils/phoneLayout';

const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

const CLIENT = {
  telegramId: 7, name: 'Анна', clientAlias: null, streak: 0, lastActiveDate: null,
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
    expect(items).toEqual(['Экспорт текстом', 'Сверка с тестом на схемы · 2 не в концептуализации', 'История версий · 2']);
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

describe('шапка: кнопка «Схема»', () => {
  it('«Схема» — кнопка-вызов диалога перед «Главное»; без клика листа нет', async () => {
    await openTab();
    expect(screen.queryByRole('tablist', { name: 'Вид концептуализации' })).toBeNull();
    const btn = screen.getByRole('button', { name: 'Схема' });
    expect(btn.getAttribute('aria-haspopup')).toBe('dialog');
    expect(btn.className).toBe('ds-btn ds-btn--secondary tcp-brief-btn');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('сводка «Коротко» — лист бумаги', async () => {
    await openTab();
    expect(screen.getByRole('region', { name: 'Коротко' }).className).toBe('pp-paper tcp-digest');
  });
});

// Шапка вкладки: заголовок и подпись есть в разметке и показываются
// на компьютере (DESKTOP_MEDIA, ≥768); на телефоне (#906) их прячет CSS под @media
// PHONE_MEDIA (utils/phoneLayout.ts) — разметка общая, useIsMobile не нужен. Верхний отступ — класс tcp-page
// (40 на ноутбуке, 20 на телефоне из .page-inner-wide), а не u-pt40.
/** Заголовок компьютерного блока для RegExp: скобки DESKTOP_MEDIA экранированы. */
const DESK = `@media ${DESKTOP_MEDIA.replace(/[()]/g, '\\$&')}`;
describe('шапка: компьютер с заголовком, телефон без (#906)', () => {
  it('h2 «Концептуализация» в разметке, прячется только под ≤767; меню — «⋯» без слова', async () => {
    await openTab();
    expect(root().querySelector('.tcp-head-title h2')?.textContent).toBe('Концептуализация');
    expect(root().querySelector('.tcp-head-title .ds-sub')).toBeNull(); // подписи нет
    expect(more().classList.contains('ds-btn--icon')).toBe(true);
    expect(more().textContent?.trim()).toBe('⋯');
    expect(root().classList.contains('tcp-page')).toBe(true);
    expect(root().classList.contains('u-pt40')).toBe(false);
    const css = readFileSync(join(__dirname, '../../styles/concept-graph.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const phoneAt = css.indexOf(`@media ${PHONE_MEDIA} {\n  .tcp-head`);
    expect(phoneAt).toBeGreaterThan(-1);
    const phone = css.slice(phoneAt);
    expect(phone).toMatch(/\.tcp-head-title \{ display: none; \}/);
    // вне телефонного блока скрытия нет
    expect(css.replace(phone.slice(0, phone.indexOf('\n}\n') + 3), '')).not.toMatch(/\.tcp-head-title[^{]*\{[^}]*display: none/);
    expect(css).toMatch(new RegExp(`${DESK} \\{\\s*\\.tcp-save \\{ margin-left: 0; \\}[\\s\\S]*?\\.tcp-more \\.ds-btn--icon \\{[^}]*width: auto`));
    // на компьютере order не нужен: порядок в DOM = видимому (B1), order у статуса — только на телефоне
    expect(css.slice(0, phoneAt)).not.toMatch(/\.tcp-(save|more)[^{]*\{[^}]*order:|\.tcp-head > \.lt-quiet \{[^}]*order/);
    // группа действий: вне медиа растворена (телефон как раньше), на ≥768 неразрывная; принудительного переноса заголовка нет
    expect(css).toMatch(/\n\.tcp-head-actions \{ display: contents; \}/);
    expect(css).toMatch(new RegExp(`${DESK} \\{\\s*\\.tcp-head-actions \\{ display: inline-flex;[^}]*margin-left: auto`));
    expect(css).not.toMatch(/\.tcp-head-title \{ flex-basis/);
    // раскрывашка «Как читать схему» на компьютере — по содержимому, не полоса
    expect(css).toMatch(new RegExp(`${DESK} \\{\\s*\\.tcp-graph \\[data-export-skip\\] > \\.ds-fold \\{ width: fit-content`));
    expect(css).toMatch(/\.tcp-page \{[^}]*padding-top: 40px/);
  });

  it('порядок в DOM шапки = видимому: заголовок, статус сохранения, «Схема», «Главное», «⋯» (Tab слева направо)', async () => {
    await openTab();
    const head = root().querySelector('.tcp-head')!;
    expect(head.children[0].matches('.tcp-head-title')).toBe(true);
    const kids = Array.from(head.querySelector(':scope > .tcp-head-actions')!.children);
    expect(kids).toHaveLength(4);
    expect(kids[0].matches('.tcp-save')).toBe(true);
    expect(kids[1].textContent).toBe('Схема');
    expect(kids[2].matches('.tcp-brief-btn')).toBe(true);
    expect(kids[2].textContent).not.toBe('Схема');
    expect(kids[3].matches('.tcp-more')).toBe(true);
  });
});
