// @vitest-environment jsdom
// «Обзор» карточки клиента: запрос, «О клиенте» и режимы, дорожка «в прошлый раз — с тех пор — сегодня», кнопки
// разделов; у нового клиента — «Первая сессия». Проверки по тексту и ролям.
import { useState } from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { ClientOverviewTab } from './ClientOverviewTab';
import type { ClientDetail } from './clientSheetTypes';
import type { TherapyClientSummary } from '../../api';
import { shiftCalendarDay } from '../../../../shared/src/utils/calendarDate';
import { todayStr } from '../../utils/format';
import { makeClientDetail } from './clientDetail.test-helpers';

const plan = vi.hoisted(() => ({ state: { items: [] as unknown[] | null, failed: false } }));
vi.mock('./plan/usePlanItems', () => ({ usePlanItems: () => plan.state }));
vi.mock('../../api', async (orig) => {
  const mod = await orig<typeof import('../../api')>();
  return { ...mod, api: { ...mod.api, getTherapyInvites: vi.fn().mockResolvedValue([]) } };
});

beforeEach(() => { plan.state = { items: [], failed: false }; });
afterEach(() => { cleanup(); localStorage.clear(); });

const offline = { telegramId: -1, urlCode: 'nnnnnnnb', offline: true, name: 'Анна', streak: 0, meetingDays: [], nextSession: null, memo: null } as unknown as TherapyClientSummary;
const online = { ...offline, telegramId: 7, urlCode: 'aaaaaaah', offline: false } as TherapyClientSummary;
const day = (ago: number) => shiftCalendarDay(todayStr(), -ago);
const note = (date: string, text: string) => ({ id: 1, therapistId: 1, clientId: 7, date, text, createdAt: `${date}T10:00:00Z` });
const task = (id: number, over: Record<string, unknown> = {}) =>
  ({ id, type: 'custom', text: `Задание ${id}`, targetDays: null, dueDate: null, done: null, completedAt: null, createdAt: '2026-11-01T10:00:00Z', ...over });
const filled = {
  localConcept: {
    currentProblems: 'Ссоры с мужем, после которых не может уснуть. И работа.', goals: 'Просить о близости прямо',
    modeIds: ['healthy_adult', 'vulnerable_child'], modeLinks: [{ modeId: 'vulnerable_child', alias: 'Маленькая Аня' }],
  },
  activeModeIds: ['healthy_adult', 'vulnerable_child'],
  notes: [note(day(7), 'Говорили про ссору. Остановились на том, что хочется тепла.')],
  clientHistory: [{ date: day(6), index: 3.8, ratings: {} }, { date: day(1), index: 6.6, ratings: {} }],
  clientDiary: [{ type: 'gratitude', date: day(2), excerpt: 'Он задержался, я опять у окна' }],
  clientTasks: [task(1, { dueDate: day(2) }), task(2, { dueDate: day(-3) })],
} as unknown as Partial<ClientDetail>;
const item = (status: string, text: string) => ({ id: 1, status, text });
const headings = () => screen.queryAllByRole('heading').map((h) => h.textContent);
const buttons = () => within(document.querySelector('.ov-more') as HTMLElement).getAllByRole('button').map((b) => b.textContent);
const show = (client: TherapyClientSummary, over: Partial<ClientDetail> = {}) => render(<ClientOverviewTab selectedClient={client} detail={makeClientDetail(over)} />);

describe('заполненный клиент', () => {
  it('запрос одной фразой, режим под своим именем, три узла дорожки и кнопки; чисел индекса и статуса нет', () => {
    const setClientTab = vi.fn();
    plan.state = { items: [item('active', 'Рескриптинг: вечер, когда ушёл отец'), { id: 2, status: 'active', text: 'Второй пункт' }], failed: false };
    show({ ...online, nextSession: `${todayStr()}T18:00` }, { ...filled, setClientTab });
    expect(screen.getByText('Ссоры с мужем, после которых не может уснуть')).toBeTruthy();
    expect(headings()).toEqual(['Сегодня', 'В прошлый раз', 'С тех пор']); // «Сегодня» первым и в DOM
    expect(screen.getByText('Остановились на том, что хочется тепла')).toBeTruthy();
    expect(screen.getByText('Стало лучше')).toBeTruthy();
    expect(screen.getByText('«Он задержался, я опять у окна»')).toBeTruthy();
    expect(screen.getByText('Рескриптинг: вечер, когда ушёл отец')).toBeTruthy();
    expect(screen.queryByText('Второй пункт')).toBeNull();
    expect(buttons()).toEqual(['Задания1', 'Цель', 'Путь', 'Записи']);
    expect(document.querySelector('.ov-seq')!.textContent).not.toMatch(/3,8|6,6/);
    expect(screen.queryByText(/ждут|индекс|Цель терапии|План работы/)).toBeNull();

    const tap = (name: string | RegExp, tab: string) => { fireEvent.click(screen.getByRole('button', { name })); expect(setClientTab).toHaveBeenLastCalledWith(tab); };
    tap('Маленькая Аня', 'concept');
    tap(/Остановились на том/, 'sessions');
    tap(/Стало лучше/, 'client_notes');
    tap(/Рескриптинг/, 'plan');
    tap('Задания, просрочено: 1', 'tasks');
    tap('Цель', 'concept');
    tap('Путь', 'plan');
    tap('Записи', 'client_notes');
  });

  it('пунктов в работе нет — тот же узел «Дальше» со ссылкой «Составить план»; план грузится или упал — узла нет', () => {
    const { rerender } = show(online, filled);
    expect(headings()).toContain('Дальше');
    expect(screen.getByRole('button', { name: 'Составить план' })).toBeTruthy();
    for (const state of [{ items: null, failed: false }, { items: null, failed: true }]) {
      plan.state = state;
      rerender(<ClientOverviewTab selectedClient={online} detail={makeClientDetail(filled)} />);
      expect(headings()).toEqual(['В прошлый раз', 'С тех пор']);
    }
  });

  it('пункты есть, но ни один не в работе — ссылка «Открыть план», а не «Составить»', () => {
    plan.state = { items: [item('new', 'Пункт на потом')], failed: false };
    show(online, filled);
    expect(screen.getByRole('button', { name: 'Открыть план' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Составить план' })).toBeNull();
  });

  it('дел нет — поле «Сегодня» по содержимому и говорит об этом; дело есть — поле обычное', () => {
    show(online, filled);
    expect(screen.getByText('Дел пока нет').closest('li')!.className).toContain('is-bare');
    cleanup();
    plan.state = { items: [item('active', 'Диалог на стульях')], failed: false };
    show(online, filled);
    expect(screen.queryByText('Дел пока нет')).toBeNull();
    expect(screen.getByText('Диалог на стульях').closest('li')!.className).not.toContain('is-bare');
  });

  it('узел без данных не рисуется: без заметок нет ни «В прошлый раз», ни «С тех пор»; без просрочки нет числа', () => {
    show(online, { ...filled, notes: [], clientTasks: [] });
    expect(headings()).toEqual(['Дальше']);
    expect(screen.getByRole('button', { name: 'Задания' }).textContent).toBe('Задания');
  });

  it('запроса словами нет, но режимы есть — крупной строки нет, ничего не выдумано', () => {
    show(online, { localConcept: { modeIds: ['punitive_critic'] }, activeModeIds: ['punitive_critic'] } as unknown as Partial<ClientDetail>);
    expect(document.querySelector('.ov-req')).toBeNull();
    expect(screen.getByRole('list', { name: 'Режимы' }).textContent).toBe('Карающий Критик');
  });
});

describe('клиент без приложения', () => {
  it('«С тех пор» и «Записей» нет; «Пригласить» раскрывает приглашение', async () => {
    show(offline, filled);
    expect(headings()).toEqual(['Дальше', 'В прошлый раз']);
    expect(buttons()).toEqual(['Задания1', 'Цель', 'Путь', 'Пригласить']);
    const invite = screen.getByRole('button', { name: 'Пригласить' });
    fireEvent.click(invite);
    expect(invite.getAttribute('aria-expanded')).toBe('true');
    expect(await screen.findByRole('button', { name: 'Пригласить в приложение' })).toBeTruthy();
  });
});

describe('новый клиент', () => {
  it('только «Первая сессия» и «Записать запрос» — в концептуализацию; у клиента с приложением приглашения нет', () => {
    const setClientTab = vi.fn();
    show(online, { setClientTab });
    expect(headings()).toEqual(['Первая сессия']);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Записать запрос']);
    fireEvent.click(screen.getByRole('button', { name: 'Записать запрос' }));
    expect(setClientTab).toHaveBeenCalledWith('concept');
  });

  it('офлайн — под карточкой «Пригласить в приложение»', () => {
    show(offline);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Записать запрос', 'Пригласить в приложение']);
  });

  it('план ещё грузится — «Первая сессия» не мигает', () => {
    plan.state = { items: null, failed: false };
    const { container } = show(online);
    expect(headings()).toEqual([]);
    expect(container.querySelector('.ov-more')).toBeNull();
  });
});

describe('«О клиенте»', () => {
  // Раскрытие «О клиенте» из «⋯» шапки живёт в detail, поэтому здесь detail — с настоящим состоянием.
  const Stateful = ({ c }: { c: TherapyClientSummary }) => {
    const [opened, setOpened] = useState<ClientDetail['memoOpenedFor']>(null);
    return <ClientOverviewTab selectedClient={c} detail={makeClientDetail({ memoOpenedFor: opened, setMemoOpenedFor: setOpened })} />;
  };

  it('заметка — строкой под запросом, поле после тапа и «Изменить»; с заметкой карточка не новая', () => {
    render(<Stateful c={{ ...online, memo: 'Работает врачом' } as TherapyClientSummary} />);
    expect(screen.queryByText('Первая сессия')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'О клиенте: Работает врачом' }));
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Изменить' }));
    expect((screen.getByRole('textbox', { name: 'О клиенте' }) as HTMLTextAreaElement).value).toBe('Работает врачом');
  });

  it('заметки нет — строки нет; «Добавить о клиенте» из шапки раскрывает поле и на пустой карточке', () => {
    const { rerender } = show(offline);
    expect(screen.queryByRole('button', { name: /О клиенте/ })).toBeNull();
    rerender(<ClientOverviewTab selectedClient={offline} detail={makeClientDetail({ memoOpenedFor: offline.urlCode })} />);
    expect(screen.getByRole('textbox', { name: 'О клиенте' })).toBeTruthy();
    expect(screen.getByText('Первая сессия')).toBeTruthy();
  });
});
