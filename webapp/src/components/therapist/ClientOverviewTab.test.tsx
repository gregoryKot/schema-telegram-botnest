// @vitest-environment jsdom
// «Обзор» карточки клиента: запрос и «О клиенте», пункт плана крупно, плитки с содержимым (без повторов вкладок);
// у нового клиента — «Первая сессия». Проверки по тексту и ролям.
import { useState } from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { ClientOverviewTab } from './ClientOverviewTab';
import { SCREEN_SHARE_KEY } from '../appShell/screenShareMode';
import type { ClientDetail } from './clientSheetTypes';
import type { TherapyClientSummary } from '../../api';
import { shiftCalendarDay } from '../../../../shared/src/utils/calendarDate';
import { todayStr } from '../../utils/format';
import { makeClientDetail } from './clientDetail.test-helpers';

const plan = { state: { items: [] as unknown[], failed: false } };
/** Карточка с планом теста: план приходит в detail вместе с остальными данными. */
const cardDetail = (over: Partial<ClientDetail> = {}) => makeClientDetail({ clientPlan: plan.state as ClientDetail['clientPlan'], ...over });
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
const actions = () => within(document.querySelector('.ov-actions') as HTMLElement).queryAllByRole('button').map((b) => b.textContent);
const show = (client: TherapyClientSummary, over: Partial<ClientDetail> = {}) => render(<ClientOverviewTab selectedClient={client} detail={cardDetail(over)} />);

describe('заполненный клиент', () => {
  it('запрос одной фразой, пункт плана первым, плитки с содержимым; чисел индекса и повторов вкладок нет', () => {
    const setClientTab = vi.fn();
    plan.state = { items: [item('active', 'Рескриптинг: вечер, когда ушёл отец'), { id: 2, status: 'active', text: 'Второй пункт' }], failed: false };
    show({ ...online, nextSession: `${todayStr()}T18:00` }, { ...filled, setClientTab });
    expect(screen.getByText('Ссоры с мужем, после которых не может уснуть')).toBeTruthy();
    expect(headings()).toEqual(['Сегодня', 'В прошлый раз', 'С тех пор', 'Задания', 'Режим']); // «Сегодня» первым и в DOM
    expect(screen.getByText('Остановились на том, что хочется тепла')).toBeTruthy();
    expect(screen.getByText('Стало лучше')).toBeTruthy();
    expect(screen.getByText('«Он задержался, я опять у окна»')).toBeTruthy();
    expect(screen.getByText('Рескриптинг: вечер, когда ушёл отец')).toBeTruthy();
    expect(screen.queryByText('Второй пункт')).toBeNull();
    expect(screen.queryByRole('button', { name: /^(Цель|Путь|Записи|Задания)$/ })).toBeNull();
    expect(actions()).toEqual([]);
    expect(document.querySelector('.ov-seq')!.textContent).not.toMatch(/3,8|6,6/);
    expect(screen.queryByText(/ждут|индекс|Цель терапии|План работы/)).toBeNull();

    const tap = (name: string | RegExp, tab: string) => { fireEvent.click(screen.getByRole('button', { name })); expect(setClientTab).toHaveBeenLastCalledWith(tab); };
    tap('Маленькая Аня', 'concept');
    tap(/Остановились на том/, 'sessions');
    tap(/Стало лучше/, 'client_notes');
    tap(/Рескриптинг/, 'plan');
    tap(/Задание 1.*ещё 1.*просрочено: 1/, 'tasks');
  });

  it('в работе ничего нет — крупно первый запланированный пункт плана', () => {
    const setClientTab = vi.fn();
    plan.state = { items: [item('done', 'Сделанное'), item('planned', 'Заметить Критика между встречами')], failed: false };
    show(online, { ...filled, setClientTab });
    expect(headings()[0]).toBe('Дальше по плану');
    fireEvent.click(screen.getByRole('button', { name: 'Заметить Критика между встречами' }));
    expect(setClientTab).toHaveBeenLastCalledWith('plan');
    expect(screen.queryByText('Сделанное')).toBeNull();
    expect(actions()).toEqual([]);
  });

  it('плана нет — акцентного поля нет, тихая кнопка «Составить план»; план грузится или упал — ни того, ни другого', () => {
    const setClientTab = vi.fn();
    const { rerender } = show(online, { ...filled, setClientTab });
    expect(document.querySelector('.ov-field')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Составить план' }));
    expect(setClientTab).toHaveBeenLastCalledWith('plan');
    for (const state of [{ items: [], failed: true }]) {
      plan.state = state;
      rerender(<ClientOverviewTab selectedClient={online} detail={cardDetail(filled)} />);
      expect(headings()).toEqual(['В прошлый раз', 'С тех пор', 'Задания', 'Режим']);
      expect(actions()).toEqual([]);
    }
  });

  it('в плане всё закрыто или отложено — поля и кнопки нет: план открывается вкладкой', () => {
    plan.state = { items: [item('done', 'Сделанное'), item('postponed', 'Отложенное')], failed: false };
    show(online, filled);
    expect(document.querySelector('.ov-field')).toBeNull();
    expect(screen.queryByRole('button', { name: /план/i })).toBeNull();
  });

  it('плитка без данных не рисуется: только задание — только она, без просрочки и «ещё»', () => {
    show(online, { clientTasks: [task(1)] } as unknown as Partial<ClientDetail>);
    expect(headings()).toEqual(['Задание']);
    expect(screen.getByRole('button', { name: 'Задание 1' }).textContent).toBe('Задание 1');
    expect(actions()).toEqual(['Составить план']);
  });

  it('показать нечего, но клиент не новый — один общий пустой блок с одной кнопкой', () => {
    const setClientTab = vi.fn();
    const { rerender } = show(online, { activeSchemaIds: ['defectiveness'], setClientTab });
    expect(headings()).toEqual(['Плана пока нет']);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Составить план']);
    plan.state = { items: [item('done', 'Сделанное')], failed: false };
    rerender(<ClientOverviewTab selectedClient={online} detail={cardDetail({ activeSchemaIds: ['defectiveness'], setClientTab })} />);
    expect(headings()).toEqual(['Открытых дел в плане нет']);
    fireEvent.click(screen.getByRole('button', { name: 'Открыть план' }));
    expect(setClientTab).toHaveBeenLastCalledWith('plan');
  });

  it('запроса словами нет, но режимы есть — крупной строки нет, ничего не выдумано', () => {
    show(online, { localConcept: { modeIds: ['punitive_critic'] }, activeModeIds: ['punitive_critic'] } as unknown as Partial<ClientDetail>);
    expect(document.querySelector('.ov-req')).toBeNull();
    expect(screen.getByRole('button', { name: 'Записать запрос' })).toBeTruthy(); // место запроса не пустует
    expect(screen.getByRole('list', { name: 'Режимы' }).textContent).toBe('Карающий Критик');
  });
});

describe('только план', () => {
  beforeEach(() => { plan.state = { items: [item('active', 'История жизни и запрос')], failed: false }; });
  it('на месте запроса — «Записать запрос», ниже одна плитка плана', () => {
    const setClientTab = vi.fn();
    show(online, { setClientTab });
    expect(headings()).toEqual(['Дальше']);
    expect(document.querySelectorAll('.ov-seq > li')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Записать запрос' }));
    expect(setClientTab).toHaveBeenCalledWith('concept');
  });
  it('запрос есть или экран видит клиент — кнопки нет', () => {
    show(online, { localConcept: { currentProblems: 'Ссоры' } } as unknown as Partial<ClientDetail>);
    expect(screen.queryByRole('button', { name: 'Записать запрос' })).toBeNull();
    cleanup();
    localStorage.setItem(SCREEN_SHARE_KEY, '1');
    show(online, { clientTasks: [task(1)] } as unknown as Partial<ClientDetail>);
    expect(headings()).toEqual(['Задание']);
    expect(screen.queryByRole('button', { name: 'Записать запрос' })).toBeNull();
  });
});

describe('показать нечего', () => {
  const bare = { activeSchemaIds: ['defectiveness'] } as Partial<ClientDetail>;

  it('план не загрузился — блок со ссылкой на план, а не «плана нет»', () => {
    plan.state = { items: [], failed: true };
    show(online, bare);
    expect(headings()).toEqual(['План не загрузился']);
    expect(screen.getByRole('button', { name: 'Открыть план' })).toBeTruthy();
  });

  it('экран видит клиент — ни блока, ни слова о записях терапевта', () => {
    localStorage.setItem(SCREEN_SHARE_KEY, '1');
    const { container } = show(online, bare);
    expect(container.textContent).toBe('');
  });
});

describe('клиент без приложения', () => {
  it('«С тех пор» нет; приглашение — тихой ссылкой, раскрывает карточку', async () => {
    plan.state = { items: [item('active', 'Диалог на стульях')], failed: false };
    show(offline, filled);
    expect(headings()).toEqual(['Дальше', 'В прошлый раз', 'Задания', 'Режим']);
    expect(actions()).toEqual(['Пригласить в приложение']);
    const invite = screen.getByRole('button', { name: 'Пригласить в приложение' });
    fireEvent.click(invite);
    expect(invite.getAttribute('aria-expanded')).toBe('true');
    expect(invite.textContent).toBe('Приглашение');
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

  it('офлайн — под блоком «Пригласить в приложение»', () => {
    show(offline);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Записать запрос', 'Пригласить в приложение']);
  });
});

describe('«О клиенте»', () => {
  // Раскрытие «О клиенте» из «⋯» шапки живёт в detail, поэтому здесь detail — с настоящим состоянием.
  const Stateful = ({ c }: { c: TherapyClientSummary }) => {
    const [opened, setOpened] = useState<ClientDetail['memoOpenedFor']>(null);
    return <ClientOverviewTab selectedClient={c} detail={cardDetail({ memoOpenedFor: opened, setMemoOpenedFor: setOpened })} />;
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
    rerender(<ClientOverviewTab selectedClient={offline} detail={cardDetail({ memoOpenedFor: offline.urlCode })} />);
    expect(screen.getByRole('textbox', { name: 'О клиенте' })).toBeTruthy();
    expect(screen.getByText('Первая сессия')).toBeTruthy();
  });
});
