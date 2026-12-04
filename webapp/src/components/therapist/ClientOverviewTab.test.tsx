// @vitest-environment jsdom
// «Обзор» карточки клиента (стиль D): строка статуса, слева работа (лист «Прошлая сессия», задания, записи клиента),
// справа справка (цель, план, свёртки). Блок без данных не рисуется; цветной лист на вкладке один.
import { useState } from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, within, fireEvent } from '@testing-library/react';
import { ClientOverviewTab } from './ClientOverviewTab';
import type { ClientDetail } from './clientSheetTypes';
import type { TherapyClientSummary } from '../../api';
import { shiftCalendarDay } from '../../../../shared/src/utils/calendarDate';
import { fmtDate, todayStr } from '../../utils/format';
import { makeClientDetail } from './clientDetail.test-helpers';

const plan = vi.hoisted(() => ({ state: { items: [] as unknown[] | null, failed: false } }));
vi.mock('./plan/usePlanItems', () => ({ usePlanItems: () => plan.state }));
vi.mock('../../api', async (orig) => {
  const mod = await orig<typeof import('../../api')>();
  return { ...mod, api: { ...mod.api, getTherapyInvites: vi.fn().mockResolvedValue([]) } };
});

beforeEach(() => { plan.state = { items: [], failed: false }; });
afterEach(() => { cleanup(); localStorage.clear(); });

const client = { telegramId: -1, name: 'Анна', streak: 0, meetingDays: [], nextSession: null } as unknown as TherapyClientSummary;
const online = { ...client, telegramId: 7 } as TherapyClientSummary;
const detailOf = makeClientDetail;
const day = (ago: number) => shiftCalendarDay(todayStr(), -ago);
const note = (id: number, date: string, text: string, work?: unknown) => ({ id, therapistId: 1, clientId: 7, date, text, work, createdAt: `${date}T10:00:00Z` });
const task = (id: number, over: Record<string, unknown> = {}) =>
  ({ id, type: 'custom', text: `Задание ${id}`, targetDays: null, dueDate: null, done: null, completedAt: null, createdAt: '2026-11-01T10:00:00Z', ...over });
const sections = (root: Element) => Array.from(root.querySelectorAll('section')).map((s) => s.getAttribute('aria-label'));
const fold = (name: RegExp) => screen.getByRole('button', { name });
const status = (root: Element) => root.querySelector('.tsd-status') as HTMLElement;

describe('ClientOverviewTab', () => {
  it('полная карточка: статус, две колонки, порядок блоков, один цветной лист, действия без стрелок', () => {
    const setClientTab = vi.fn();
    const w = [{ id: 'w1', kind: 'technique', refId: 'chairwork', modeIds: ['punitive_critic'], schemaIds: [], needIds: [], fields: {} }];
    plan.state = { items: [{ id: 1, status: 'active', text: 'Письмо Уязвимому Ребёнку' }, { id: 2, status: 'planned', text: 'Не показывать' }], failed: false };
    const { container } = render(<ClientOverviewTab selectedClient={online} detail={detailOf({
      setClientTab,
      localConcept: { goals: 'Меньше самокритики' },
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
    expect(Array.from(ov.children).map((c) => `${c.tagName.toLowerCase()}.${c.className.split(' ')[0]}`)).toEqual(['div.tsd-status', 'div.tb-col', 'aside.tb-col']);
    const [main, aside] = Array.from(ov.querySelectorAll(':scope > .tb-col')) as HTMLElement[];
    // «Между сессиями» в DOM — первой в правой колонке: на телефоне идёт сразу за заданиями, в сетке — сверху.
    expect(sections(main)).toEqual(['Прошлая сессия', 'Задания · 2']);
    expect(sections(aside)).toEqual(['Между сессиями', 'Цель терапии', 'План · в работе']);
    expect(ov.querySelectorAll('.tsd-sheet')).toHaveLength(1);
    expect(ov.querySelector('.pp-paper, .pp-leaf, .tone-tint, .tone-fill, .ds-chip')).toBeNull();
    expect(Array.from(ov.querySelectorAll('button')).filter((b) => b.textContent!.includes('→'))).toEqual([]);

    expect(status(ov).textContent).toBe('прошлая сессия 2 месяца назад2 задания ждут1 просроченоиндекс 5,0 → 7,5');
    expect(within(status(ov)).getByText('1 просрочено').className).toBe('ov-status-strong');

    const sheet = ov.querySelector('.tsd-sheet') as HTMLElement;
    expect(sheet.querySelector('.tsd-eyebrow')!.textContent).toBe(`${fmtDate(day(65))} · 2 месяца назад`);
    expect(within(sheet).getByRole('heading', { level: 2, name: 'Прошлая сессия' })).toBeTruthy();
    expect(within(sheet).getByText('Текст заметки').className).toBe('tsd-text ov-note');
    expect(within(sheet).getByText('Делали: Работа со стульями')).toBeTruthy();

    const tasks = within(main).getByRole('region', { name: /^Задания/ });
    const rows = Array.from(tasks.querySelectorAll('.tb-task')).map((r) => r.textContent);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toContain('Задание 3');
    expect(rows[0]).toContain('Просрочено');
    expect(rows[1]).toMatch(/Задание 1.*до /);
    expect(tasks.querySelector('.cp-task-acts')).toBeNull();
    expect(within(tasks).queryByRole('button', { name: /Отметить выполненным|Действия с заданием/ })).toBeNull();
    fireEvent.click(within(tasks).getByRole('button', { name: 'Все задания' }));
    expect(setClientTab).toHaveBeenLastCalledWith('tasks');

    const between = within(aside).getByRole('region', { name: 'Между сессиями' });
    expect(between.querySelector('.tn-quiet .tb-note-title')!.textContent).toBe('Благодарность');
    expect(within(between).getByText('Спасибо за день')).toBeTruthy();
    fireEvent.click(within(between).getByRole('button', { name: 'Все записи' }));
    expect(setClientTab).toHaveBeenLastCalledWith('client_notes');

    expect(within(aside).getByText('Меньше самокритики').className).toBe('ov-goal');
    fireEvent.click(within(aside).getByRole('button', { name: 'Концептуализация' }));
    expect(setClientTab).toHaveBeenLastCalledWith('concept');
    expect(within(aside).getByText('Письмо Уязвимому Ребёнку')).toBeTruthy();
    expect(within(aside).queryByText('Не показывать')).toBeNull();
    fireEvent.click(within(aside).getByRole('button', { name: 'Открыть план' }));
    expect(setClientTab).toHaveBeenLastCalledWith('plan');

    const folds = Array.from(aside.querySelectorAll('.tcp-folds > .tcp-fold > button'));
    expect(folds.map((b) => b.querySelector('.tcp-fold-title')!.textContent)).toEqual(['Схемы', 'Режимы', 'Что было сделано']);
    expect(folds.map((b) => b.getAttribute('aria-expanded'))).toEqual(['false', 'false', 'false']);
    expect(fold(/^Схемы/).textContent).toContain('1 домен');
    expect(fold(/^Режимы/).textContent).toContain('1 группа');
    expect(screen.queryByText('не в приложении')).toBeNull();
    expect(screen.queryByText('Заданий нет')).toBeNull();
  });

  it('свёртки закрыты: имена схем и режимов и строки сделанного появляются после клика по шапке', () => {
    const setClientTab = vi.fn();
    const work = (id: string) => [{ id, kind: 'technique', refId: 'chairwork', modeIds: ['punitive_critic'], schemaIds: ['abandonment'], needIds: [], fields: {} }];
    const notes = [{ id: 2, date: '2026-11-08', text: '', work: work('w2') }, { id: 1, date: '2026-11-01', text: 'Текст', work: work('w1') }];
    const { container } = render(<ClientOverviewTab selectedClient={client} detail={detailOf({
      setClientTab, notes, notesPage: { notes, total: 2 },
      activeSchemaIds: ['abandonment'],
      activeModeIds: ['punitive_critic', 'vulnerable_child'],
      localConcept: { modeLinks: [{ modeId: 'punitive_critic', alias: 'Судья', done: [{ techniqueId: 'chairwork', day: '2026-11-08' }] }] },
    } as unknown as Partial<ClientDetail>)} />);
    expect(screen.queryByText('Покинутость / Нестабильность')).toBeNull();
    expect(screen.queryByText('Судья (Карающий Критик)')).toBeNull();
    expect(container.querySelector('.tk-done-row')).toBeNull();

    fireEvent.click(fold(/^Схемы/));
    expect(screen.getByText('Покинутость / Нестабильность')).toBeTruthy();
    fireEvent.click(fold(/^Режимы/));
    expect(screen.getByText('Судья (Карающий Критик)')).toBeTruthy();
    expect(screen.getByText('Уязвимый Ребёнок')).toBeTruthy();

    // Пункт итогов и отметка «Делали сегодня» за тот же день — один раз.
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

  it('сделанного нет — свёртки «Что было сделано» нет; режимов нет — свёртки «Режимы» нет, схемы на месте', () => {
    render(<ClientOverviewTab selectedClient={online} detail={detailOf({ notes: [note(1, '2026-10-20', 'Текст')], activeSchemaIds: ['abandonment'] } as unknown as Partial<ClientDetail>)} />);
    expect(screen.queryByText('Что было сделано')).toBeNull();
    expect(screen.queryByText(/пока пусто/)).toBeNull();
    expect(fold(/^Схемы/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Режимы/ })).toBeNull();
  });

  it('заметка без текста — только «Делали: …»; заданий нет — «Заданий нет»; плана нет — «Составить» ведёт в «План»', () => {
    const setClientTab = vi.fn();
    const w = [{ id: 'w1', kind: 'technique', refId: 'chairwork', modeIds: [], schemaIds: [], needIds: [], fields: {} }];
    const { container } = render(<ClientOverviewTab selectedClient={online} detail={detailOf({ setClientTab, notes: [note(1, day(0), '', w)] } as unknown as Partial<ClientDetail>)} />);
    expect(container.querySelector('.tsd-eyebrow')!.textContent).toBe(`${fmtDate(day(0))} · сегодня`);
    expect(container.querySelector('.ov-note')).toBeNull();
    expect(screen.getByText('Делали: Работа со стульями')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Задания' })).getByText('Заданий нет')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'План' })).getByText('Плана работы нет')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Составить' }));
    expect(setClientTab).toHaveBeenCalledWith('plan');
  });

  it('пункты плана есть, но активных нет, и сбой загрузки плана — блока «План» нет', () => {
    const detail = detailOf({ localConcept: { goals: 'Цель' } });
    plan.state = { items: [{ id: 1, status: 'planned', text: 'Позже' }], failed: false };
    const { rerender } = render(<ClientOverviewTab selectedClient={online} detail={detail} />);
    expect(screen.queryByText(/^План/)).toBeNull();
    plan.state = { items: null, failed: true };
    rerender(<ClientOverviewTab selectedClient={online} detail={detail} />);
    expect(screen.queryByText(/^План/)).toBeNull();
    expect(screen.queryByText(/Составить/)).toBeNull();
  });

  it('больше пяти заданий — «ещё N» раскрывает остальные; длинная заметка — «Показать целиком» снимает ограничение', () => {
    const long = Array.from({ length: 10 }, (_, i) => `Строка ${i + 1}`).join('\n');
    const { container } = render(<ClientOverviewTab selectedClient={online} detail={detailOf({
      notes: [note(1, day(3), long)],
      clientTasks: Array.from({ length: 7 }, (_, i) => task(i + 1)),
    } as unknown as Partial<ClientDetail>)} />);
    const sec = screen.getByRole('region', { name: 'Задания · 7' });
    expect(sec.querySelectorAll('.tb-task')).toHaveLength(5);
    fireEvent.click(within(sec).getByRole('button', { name: 'ещё 2' }));
    expect(sec.querySelectorAll('.tb-task')).toHaveLength(7);
    expect(within(sec).queryByRole('button', { name: /^ещё/ })).toBeNull();
    expect(container.querySelector('.ov-note')!.classList.contains('is-clamped')).toBe(true);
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
    expect(ov.querySelector('aside, .tsd-sheet, section')).toBeNull();
    expect(within(status(ov)).getByText('не в приложении')).toBeTruthy();
    expect(ov.querySelector('.pp-empty')!.textContent).toBe('Сюда попадут прошлая сессия, задания и записи клиента.');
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

  it('«О клиенте»: сохранённая заметка — свёртка закрыта, поле после клика; стёрли на сервере — свёртка остаётся', () => {
    const withMemo = { ...client, memo: 'Работает врачом' } as unknown as TherapyClientSummary;
    const { rerender } = render(<Stateful c={withMemo} />);
    expect(fold(/^О клиенте/).getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByLabelText('О клиенте')).toBeNull();
    rerender(<Stateful c={{ ...withMemo, memo: null } as unknown as TherapyClientSummary} />);
    fireEvent.click(fold(/^О клиенте/));
    expect((screen.getByLabelText('О клиенте') as HTMLTextAreaElement).value).toBe('Работает врачом');
  });

  it('«О клиенте»: заметки нет — свёртки нет; шапка раскрыла её (memoOpenedFor = клиент) — поле в DOM и раскрыто, и на пустой карточке', () => {
    const { rerender } = render(<ClientOverviewTab selectedClient={client} detail={detailOf()} />);
    expect(screen.queryByRole('button', { name: /^О клиенте/ })).toBeNull();
    rerender(<ClientOverviewTab selectedClient={client} detail={detailOf({ memoOpenedFor: client.telegramId })} />);
    expect(fold(/^О клиенте/).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByLabelText('О клиенте')).toBeTruthy();
    cleanup();
    render(<ClientOverviewTab selectedClient={client} detail={detailOf({ memoOpenedFor: client.telegramId, localConcept: { goals: 'Цель' } })} />);
    expect(screen.getByLabelText('О клиенте').closest('aside')).toBeTruthy();
  });
});
