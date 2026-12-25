// @vitest-environment jsdom
// «Обзор» карточки клиента: вспомнить человека за минуту до встречи. Слева кто это, прошлая сессия и что было
// между; справа с чего начать, что включается, цель, путь, задания. Блок без данных не рисуется; цветной лист на вкладке один.
import { useState } from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { act, render as rtlRender, screen, cleanup, within, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ClientOverviewTab } from './ClientOverviewTab';
import type { ClientDetail } from './clientSheetTypes';
import type { TherapyClientSummary } from '../../api';
import { shiftCalendarDay } from '../../../../shared/src/utils/calendarDate';
import { fmtDate, todayStr } from '../../utils/format';
import { makeClientDetail } from './clientDetail.test-helpers';
import { setScreenShare } from '../appShell/screenShareMode';
const render = (ui: Parameters<typeof rtlRender>[0]) => rtlRender(ui, { wrapper: MemoryRouter }); // вкладки пишут объект в адрес (clientObjectParam)

const plan = vi.hoisted(() => ({ state: { items: [] as unknown[] | null, failed: false } }));
vi.mock('./plan/usePlanItems', () => ({ usePlanItems: () => plan.state }));
const path = vi.hoisted(() => ({ state: null as unknown }));
vi.mock('./plan/path/usePath', () => ({ usePath: () => ({ path: path.state }) }));
vi.mock('../../api', async (orig) => {
  const mod = await orig<typeof import('../../api')>();
  return { ...mod, api: { ...mod.api, getTherapyInvites: vi.fn().mockResolvedValue([]) } };
});

beforeEach(() => { plan.state = { items: [], failed: false }; path.state = null; });
afterEach(() => { cleanup(); act(() => setScreenShare(false)); localStorage.clear(); });

const client = { telegramId: -1, urlCode: 'nnnnnnnb', offline: true, name: 'Анна', streak: 0, meetingDays: [], nextSession: null } as unknown as TherapyClientSummary;
const online = { ...client, telegramId: 7, urlCode: 'aaaaaaah', offline: false } as TherapyClientSummary;
const detailOf = makeClientDetail;
const day = (ago: number) => shiftCalendarDay(todayStr(), -ago);
const note = (id: number, date: string, text: string, work?: unknown) => ({ id, therapistId: 1, clientId: 7, date, text, work, createdAt: `${date}T10:00:00Z` });
const task = (id: number, over: Record<string, unknown> = {}) =>
  ({ id, type: 'custom', text: `Задание ${id}`, targetDays: null, dueDate: null, done: null, completedAt: null, createdAt: '2026-11-01T10:00:00Z', ...over });
const sections = (root: Element) => Array.from(root.querySelectorAll('section')).map((s) => s.getAttribute('aria-label'));
const fold = (name: RegExp) => screen.getByRole('button', { name });
const status = (root: Element) => root.querySelector('.tsd-status') as HTMLElement;

describe('ClientOverviewTab', () => {
  it('полная карточка: без нажатий видно, кто это, что включается, на чём остановились, что сегодня и что между сессиями', () => {
    const setClientTab = vi.fn();
    const w = [{ id: 'w1', kind: 'technique', refId: 'chairwork', modeIds: ['punitive_critic'], schemaIds: [], needIds: [], fields: {} }];
    plan.state = { items: [{ id: 1, status: 'active', text: 'Письмо Уязвимому Ребёнку' }, { id: 2, status: 'planned', text: 'Не показывать' }], failed: false };
    const { container } = render(<ClientOverviewTab selectedClient={{ ...online, memo: 'Две дочери, работает врачом', nextSession: day(0) }} detail={detailOf({
      setClientTab,
      localConcept: { goals: 'Меньше самокритики', currentProblems: 'Ссоры с мужем', modeLinks: [{ modeId: 'vulnerable_child', alias: 'Маленькая Аня', manifest: 'плачет, когда уходят' }] },
      activeSchemaIds: ['abandonment', 'emotional_deprivation'],
      activeModeIds: ['vulnerable_child'],
      notes: [note(1, day(65), 'Текст заметки', w)],
      notesPage: { notes: [note(1, day(65), 'Текст заметки', w)], total: 1 },
      clientTasks: [task(1, { dueDate: day(-10) }), task(2, { done: true, completedAt: `${day(1)}T10:00:00Z` }), task(3, { dueDate: day(3) })],
      clientHistory: [{ date: day(1), index: 7.5, ratings: {} }, { date: day(40), index: 5, ratings: {} }],
      clientDiary: [{ type: 'gratitude', date: day(2), excerpt: 'Спасибо за день' }],
    } as unknown as Partial<ClientDetail>)} />);
    const ov = container.querySelector('.tk-ov') as HTMLElement;
    expect(ov.classList.contains('ds-page')).toBe(true);
    expect(Array.from(ov.children).map((c) => `${c.tagName.toLowerCase()}.${c.className.split(' ')[0]}`)).toEqual(['div.tsd-status', 'div.tcp-blank']);
    expect(sections(ov)).toEqual(['Запрос', 'О клиенте', 'Прошлая сессия', 'Между сессиями', 'Сегодня на сессии', 'Что включается', 'Цель терапии', 'Задания']);
    expect(ov.querySelectorAll('.tcp-sheet-text')).toHaveLength(1);
    const main = ov;
    expect(screen.getByText('Ссоры с мужем')).toBeTruthy();
    expect(screen.getByText('Две дочери, работает врачом')).toBeTruthy();
    const recall = screen.getByRole('region', { name: 'Что включается' });
    expect(recall.querySelector('li')!.textContent).toBe('Маленькая Аня (Уязвимый Ребёнок)плачет, когда уходят');
    expect(recall.querySelector('.ov-schemas')!.textContent).toMatch(/^Схемы: .+ · .+/);

    expect(status(ov).textContent).toBe('2 задания ждут1 просрочено');
    expect(within(status(ov)).getByText('1 просрочено').className).toBe('ov-status-strong');

    const last = within(main).getByRole('region', { name: 'Прошлая сессия' });
    expect(last.querySelector('.tcp-blank-h small')!.textContent).toBe(`${fmtDate(day(65))} · 2 месяца назад`);
    expect(within(last).getByRole('heading', { level: 3, name: 'Прошлая сессия' })).toBeTruthy();
    expect(within(last).getByText('Текст заметки').className).toBe('ov-note');
    expect(within(last).getByText('Делали: Работа со стульями')).toBeTruthy();

    const tasks = within(main).getByRole('region', { name: 'Задания' });
    expect(tasks.querySelector('.tcp-blank-h small')!.textContent).toBe('2');
    const rows = Array.from(tasks.querySelectorAll('.tcp-row')) as HTMLElement[];
    expect(rows).toHaveLength(3);
    expect(rows[0].textContent).toContain('Задание 3');
    expect(rows[0].querySelector('.is-att')!.textContent).toMatch(/^срок прошёл \d/);
    expect(rows[1].textContent).toContain('Задание 1');
    expect(rows[1].querySelector('.is-att')).toBeNull();
    expect(rows[2].classList.contains('is-done')).toBe(true);
    expect(within(tasks).queryByRole('button', { name: /Отметить выполненным|Действия с заданием/ })).toBeNull();
    fireEvent.click(within(tasks).getByRole('button', { name: 'Все задания' }));
    expect(setClientTab).toHaveBeenLastCalledWith('tasks');

    const between = within(main).getByRole('region', { name: 'Между сессиями' });
    const [index, entry] = Array.from(between.querySelectorAll('.tcp-row')) as HTMLElement[];
    expect(index.textContent).toBe(`Индекс дня стал выше: 5,0 → 7,5средняя оценка пяти потребностей, из 10 · ${fmtDate(day(40))} → ${fmtDate(day(1))}`);
    expect(entry.textContent).toContain('Благодарность');
    fireEvent.click(entry);
    expect(setClientTab).toHaveBeenLastCalledWith('client_notes');
    fireEvent.click(within(between).getByRole('button', { name: 'Все записи' }));
    expect(setClientTab).toHaveBeenLastCalledWith('client_notes');

    expect(screen.getByText('Меньше самокритики').className).toContain('ov-goal');
    const planSec = screen.getByRole('region', { name: 'Сегодня на сессии' });
    expect(Array.from(planSec.querySelectorAll('.tcp-row')).map((r) => r.textContent)).toEqual(['Письмо Уязвимому Ребёнку']);
    fireEvent.click(within(planSec).getByRole('button', { name: 'Письмо Уязвимому Ребёнку' }));
    expect(setClientTab).toHaveBeenLastCalledWith('plan');

    const folds = Array.from(ov.querySelectorAll('.tcp-folds > .tcp-fold > button'));
    expect(folds.map((b) => b.querySelector('.tcp-fold-title')!.textContent)).toEqual(['Что было сделано']);
    expect(screen.queryByText('не в приложении')).toBeNull();
    expect(screen.queryByText('Заданий нет')).toBeNull();
  });

  it('«Что было сделано»: свёртка закрыта, строки появляются после клика; пункт итогов и отметка за тот же день — один раз', () => {
    const setClientTab = vi.fn();
    const work = (id: string) => [{ id, kind: 'technique', refId: 'chairwork', modeIds: ['punitive_critic'], schemaIds: ['abandonment'], needIds: [], fields: {} }];
    const notes = [{ id: 2, date: '2026-11-08', text: '', work: work('w2') }, { id: 1, date: '2026-11-01', text: 'Текст', work: work('w1') }];
    const { container } = render(<ClientOverviewTab selectedClient={client} detail={detailOf({
      setClientTab, notes, notesPage: { notes, total: 2 },
      activeSchemaIds: ['abandonment'],
      activeModeIds: ['punitive_critic', 'vulnerable_child'],
      localConcept: { modeLinks: [{ modeId: 'punitive_critic', alias: 'Судья', done: [{ techniqueId: 'chairwork', day: '2026-11-08' }] }] },
    } as unknown as Partial<ClientDetail>)} />);
    expect(container.querySelector('.tk-done-row')).toBeNull();
    expect(fold(/^Что было сделано/).querySelector('.tcp-fold-sub')!.textContent).toBe(fmtDate('2026-11-08'));
    fireEvent.click(fold(/^Что было сделано/));
    const block = fold(/^Что было сделано/).closest('.tcp-fold') as HTMLElement;
    const row = block.querySelector('.tk-done-row') as HTMLElement;
    expect(block.querySelectorAll('.tk-done-row')).toHaveLength(1);
    expect(row.textContent).toContain('Работа со стульями');
    expect(row.textContent).toContain('2 раза · последний — ');
    expect(Array.from(block.querySelectorAll('.tk-done-with > li')).map((li) => li.textContent)).toEqual(['Судья (Карающий Критик) — 2 раза', 'Покинутость / Нестабильность — 2 раза']);
    expect(within(block).queryByText('Потребности')).toBeNull();
    fireEvent.click(within(block).getByRole('button', { name: 'Журнал' }));
    expect(setClientTab).toHaveBeenCalledWith('tasks');
  });

  it('«Что было сделано» без итогов нет', () => {
    render(<ClientOverviewTab selectedClient={online} detail={detailOf({ notes: [note(1, '2026-10-20', 'Текст')], activeSchemaIds: ['abandonment'] } as unknown as Partial<ClientDetail>)} />);
    expect(screen.queryByText('Что было сделано')).toBeNull();
  });

  it('заметка без текста — только «Делали: …»; заданий и плана нет — тихие строки без разделов: «Дать задание» открывает выдачу, «Составить» ведёт в «План»', () => {
    const setClientTab = vi.fn();
    const setShowAssign = vi.fn();
    const w = [{ id: 'w1', kind: 'technique', refId: 'chairwork', modeIds: [], schemaIds: [], needIds: [], fields: {} }];
    const { container } = render(<ClientOverviewTab selectedClient={online} detail={detailOf({ setClientTab, setShowAssign, notes: [note(1, day(0), '', w)] } as unknown as Partial<ClientDetail>)} />);
    expect(container.querySelector('.tcp-blank-h small')!.textContent).toBe(`${fmtDate(day(0))} · сегодня`);
    expect(container.querySelector('.ov-note')).toBeNull();
    expect(screen.getByText('Делали: Работа со стульями')).toBeTruthy();
    expect(sections(container)).toEqual(['Прошлая сессия']);
    expect(container.querySelector('.tsd-status')).toBeNull();
    expect(Array.from(container.querySelectorAll('.ov-quiet')).map((q) => q.textContent)).toEqual(['Плана работы нетСоставить', 'Заданий нетДать задание']);
    fireEvent.click(screen.getByRole('button', { name: 'Дать задание' }));
    expect(setShowAssign).toHaveBeenCalledWith(true);
    fireEvent.click(screen.getByRole('button', { name: 'Составить' }));
    expect(setClientTab).toHaveBeenCalledWith('plan');
  });

  it('путь идёт — название фазы, под ним номер и неделя, тап ведёт в «План»; пути нет — раздела нет', () => {
    const setClientTab = vi.fn();
    const phase = (startedAt: string | null) => ({ name: 'Работа с режимами', weeks: 4, startedAt, endedAt: null });
    path.state = { startDate: day(13 * 7), phases: [{ ...phase(day(13 * 7)), endedAt: day(7) }, phase(day(7)), phase(null)] };
    render(<ClientOverviewTab selectedClient={online} detail={detailOf({ setClientTab, localConcept: { goals: 'Цель' } } as unknown as Partial<ClientDetail>)} />);
    fireEvent.click(within(screen.getByRole('region', { name: 'Путь терапии' })).getByRole('button', { name: /^Работа с режимами/ }));
    expect(screen.getByText('Фаза 2 · 14-я неделя')).toBeTruthy();
    expect(setClientTab).toHaveBeenCalledWith('plan');
    cleanup();
    path.state = null;
    render(<ClientOverviewTab selectedClient={online} detail={detailOf({ localConcept: { goals: 'Цель' } })} />);
    expect(screen.queryByText(/^Путь/)).toBeNull();
  });

  it('пункты плана есть, но активных нет, и сбой загрузки плана — раздела плана нет', () => {
    const detail = detailOf({ localConcept: { goals: 'Цель' } });
    plan.state = { items: [{ id: 1, status: 'planned', text: 'Позже' }], failed: false };
    const { rerender } = render(<ClientOverviewTab selectedClient={online} detail={detail} />);
    expect(sections(document.body)).toEqual(['Цель терапии']);
    plan.state = { items: null, failed: true };
    rerender(<ClientOverviewTab selectedClient={online} detail={detail} />);
    expect(sections(document.body)).toEqual(['Цель терапии']);
    expect(screen.queryByText(/Составить/)).toBeNull();
  });

  it('больше пяти заданий — «ещё N» раскрывает остальные; длинная заметка — «Показать целиком» снимает ограничение', () => {
    const long = Array.from({ length: 10 }, (_, i) => `Строка ${i + 1}`).join('\n');
    const { container } = render(<ClientOverviewTab selectedClient={online} detail={detailOf({
      notes: [note(1, day(3), long)],
      clientTasks: Array.from({ length: 7 }, (_, i) => task(i + 1)),
    } as unknown as Partial<ClientDetail>)} />);
    const sec = screen.getByRole('region', { name: 'Задания' });
    expect(sec.querySelectorAll('.tcp-row')).toHaveLength(5);
    fireEvent.click(within(sec).getByRole('button', { name: 'ещё 2' }));
    expect(sec.querySelectorAll('.tcp-row')).toHaveLength(7);
    expect(within(sec).queryByRole('button', { name: /^ещё/ })).toBeNull();
    expect(container.querySelector('.ov-note')!.classList.contains('is-clamped')).toBe(true);
    expect(sections(container)).toEqual(['Прошлая сессия', 'Задания']);
    fireEvent.click(screen.getByRole('button', { name: 'Показать целиком' }));
    expect(container.querySelector('.ov-note')!.classList.contains('is-clamped')).toBe(false);
    expect(screen.queryByRole('button', { name: 'Показать целиком' })).toBeNull();
  });

  it('офлайн-клиент: «не в приложении» и «Пригласить» в строке статуса; клик раскрывает приглашение под строкой; «Между сессиями» нет', async () => {
    const { container } = render(<ClientOverviewTab selectedClient={client} detail={detailOf({
      localConcept: { goals: 'Меньше самокритики' },
      clientDiary: [{ type: 'gratitude', date: day(2), excerpt: 'Спасибо за день' }],
    } as unknown as Partial<ClientDetail>)} />);
    const line = status(container);
    expect(within(line).getByText('не в приложении')).toBeTruthy();
    expect(screen.queryByText('Между сессиями')).toBeNull();
    expect(screen.queryByText(/Прошлая сессия/)).toBeNull();
    expect(screen.queryByText(/кабинет спросит/)).toBeNull();
    const act = within(line).getByRole('button', { name: 'Пригласить' });
    expect(act.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(act);
    expect(act.getAttribute('aria-expanded')).toBe('true');
    expect(await screen.findByRole('button', { name: 'Пригласить в приложение' })).toBeTruthy();
    const panel = screen.getByText(/кабинет спросит/).closest('.ov-invite') as HTMLElement;
    expect(panel.className).toBe('tsd-fold ov-wide ov-invite');
    expect(line.nextElementSibling).toBe(panel);
  });

  it('совсем пустая карточка: статус с приглашением, один пустой блок и кнопка; правой колонки, «Заданий нет» и «Плана работы нет» нет', () => {
    const setClientTab = vi.fn();
    const { container } = render(<ClientOverviewTab selectedClient={client} detail={detailOf({ setClientTab })} />);
    const ov = container.querySelector('.tk-ov') as HTMLElement;
    expect(Array.from(ov.children).map((c) => c.className.split(' ')[0])).toEqual(['tsd-status', 'tb-col']);
    expect(ov.querySelector('.pp-paper, section')).toBeNull();
    expect(within(status(ov)).getByText('не в приложении')).toBeTruthy();
    expect(ov.querySelector('.pp-empty')!.textContent).toBe('Сюда попадут запрос, прошлая сессия, задания и записи клиента.');
    expect(screen.queryByText('Заданий нет')).toBeNull();
    expect(screen.queryByText('Плана работы нет')).toBeNull();
    expect(screen.queryByLabelText('О клиенте')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Заполнить концептуализацию' }));
    expect(setClientTab).toHaveBeenCalledWith('concept');
  });

  it('пустая карточка клиента с приложением — строки статуса нет; план ещё грузится — карточка не пуста, «Заполнить» не мигает', () => {
    const { container, rerender } = render(<ClientOverviewTab selectedClient={online} detail={detailOf()} />);
    expect(container.querySelector('.tsd-status')).toBeNull();
    expect(screen.getByRole('button', { name: 'Заполнить концептуализацию' })).toBeTruthy();
    plan.state = { items: null, failed: false };
    rerender(<ClientOverviewTab selectedClient={online} detail={detailOf()} />);
    expect(screen.queryByRole('button', { name: /Заполнить/ })).toBeNull();
  });

  // Раскрытие «О клиенте» живёт в detail (его пишет «⋯» шапки), поэтому здесь detail — с настоящим состоянием.
  const Stateful = ({ c }: { c: TherapyClientSummary }) => {
    const [opened, setOpened] = useState<ClientDetail['memoOpenedFor']>(null);
    return <ClientOverviewTab selectedClient={c} detail={detailOf({ memoOpenedFor: opened, setMemoOpenedFor: setOpened })} />;
  };

  it('«О клиенте»: сохранённая заметка видна текстом и на карточке, где больше ничего нет; стёрли на сервере — раздел остаётся', () => {
    const withMemo = { ...client, memo: 'Работает врачом' } as unknown as TherapyClientSummary;
    const { rerender } = render(<Stateful c={withMemo} />);
    expect(screen.getByText('Работает врачом')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Заполнить/ })).toBeNull();
    rerender(<Stateful c={{ ...withMemo, memo: null } as unknown as TherapyClientSummary} />);
    expect(screen.getByRole('region', { name: 'О клиенте' })).toBeTruthy();
  });

  it('«О клиенте»: заметки нет — раздела нет; шапка раскрыла его (memoOpenedFor = клиент) — поле в DOM, и на пустой карточке', () => {
    const { rerender } = render(<ClientOverviewTab selectedClient={client} detail={detailOf()} />);
    expect(screen.queryByRole('region', { name: 'О клиенте' })).toBeNull();
    rerender(<ClientOverviewTab selectedClient={client} detail={detailOf({ memoOpenedFor: client.urlCode })} />);
    expect(screen.getByRole('textbox', { name: 'О клиенте' })).toBeTruthy();
    cleanup();
    render(<ClientOverviewTab selectedClient={client} detail={detailOf({ memoOpenedFor: client.urlCode, localConcept: { goals: 'Цель' } })} />);
    expect(screen.getByRole('textbox', { name: 'О клиенте' })).toBeTruthy();
  });

  it('клиент с приложением ничего не записал с прошлой сессии — так и сказано, старые записи не выдаются за новые', () => {
    const { container } = render(<ClientOverviewTab selectedClient={online} detail={detailOf({
      notes: [note(1, day(3), 'Текст')], clientDiary: [{ type: 'gratitude', date: day(9), excerpt: 'Давнее' }],
    } as unknown as Partial<ClientDetail>)} />);
    expect(sections(container)).toEqual(['Прошлая сессия']);
    expect(screen.getByText('С прошлой сессии записей нет')).toBeTruthy();
    expect(screen.queryByText('Давнее')).toBeNull();
  });

  it('«Показ экрана»: записей терапевта на экране нет, даже показанной клиенту концептуализации; выключили — всё вернулось', () => {
    plan.state = { items: [{ id: 1, status: 'active', text: 'Рескриптинг про отца' }], failed: false };
    path.state = { startDate: day(7), phases: [{ name: 'Работа с режимами', weeks: 4, startedAt: day(7), endedAt: null }] };
    const w = [{ id: 'w1', kind: 'technique', refId: 'chairwork', modeIds: ['punitive_critic'], schemaIds: [], needIds: [], fields: {} }];
    const detail = detailOf({
      concept: { sharedWithClientAt: '2026-12-01T10:00:00Z' }, localConcept: { goals: 'Моя цель', currentProblems: 'Мой запрос' }, activeModeIds: ['vulnerable_child'],
      notes: [note(1, day(3), 'Моя заметка', w)], clientTasks: [task(1)],
    } as unknown as Partial<ClientDetail>);
    const c = { ...online, memo: 'Личное о клиенте' };
    act(() => setScreenShare(true));
    const { container } = render(<ClientOverviewTab selectedClient={c} detail={detail} />);
    expect(sections(container)).toEqual(['Задания']);
    expect(container.textContent).not.toMatch(/Моя|Мой|Личное|Уязвимый|Рескриптинг|Работа с|Что было сделано/);
    expect(screen.getByText(/^Показ экрана:/)).toBeTruthy();
    act(() => setScreenShare(false));
    expect(screen.getByText('Личное о клиенте')).toBeTruthy();
    expect(screen.getByText('Моя заметка')).toBeTruthy();
  });
});
