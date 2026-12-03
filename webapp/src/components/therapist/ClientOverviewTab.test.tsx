// @vitest-environment jsdom
// «Обзор» карточки клиента: слева формула (цель, «О клиенте», схемы и режимы), справа работа (прошлая сессия, задания,
// план, между сессиями, сделанное, приглашение). Блок без данных не рисуется; объяснений пустого состояния нет.
import { useState } from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, within, fireEvent } from '@testing-library/react';
import { ClientOverviewTab } from './ClientOverviewTab';
import type { ClientDetail } from './clientSheetTypes';
import type { TherapyClientSummary } from '../../api';
import { SCHEMA_DOMAINS } from '../../schemaTherapyData';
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
afterEach(cleanup);

const client = { telegramId: -1, name: 'Анна', streak: 0, meetingDays: [], nextSession: null } as unknown as TherapyClientSummary;
const online = { ...client, telegramId: 7 } as TherapyClientSummary;
const detailOf = makeClientDetail;
const day = (ago: number) => shiftCalendarDay(todayStr(), -ago);
const note = (id: number, date: string, text: string, work?: unknown) => ({ id, therapistId: 1, clientId: 7, date, text, work, createdAt: `${date}T10:00:00Z` });
const task = (id: number, over: Record<string, unknown> = {}) =>
  ({ id, type: 'custom', text: `Задание ${id}`, targetDays: null, dueDate: null, done: null, completedAt: null, createdAt: '2026-11-01T10:00:00Z', ...over });
const heads = (root: HTMLElement) => within(root).queryAllByRole('heading', { level: 2 }).map((h) => h.textContent);

describe('ClientOverviewTab', () => {
  it('офлайн-клиент без заметок: нет «Прошлой сессии», «Между сессиями» и абзацев-объяснений; есть строка приглашения', () => {
    const { container } = render(<ClientOverviewTab selectedClient={client} detail={detailOf({ localConcept: { goals: 'Меньше самокритики' } })} />);
    const work = container.querySelector('.ov2-work') as HTMLElement;
    expect(screen.queryByText(/Прошлая сессия/)).toBeNull();
    expect(screen.queryByText('Между сессиями')).toBeNull();
    expect(screen.queryByText(/пока пусто/)).toBeNull();
    expect(within(work).getByText('Не в приложении')).toBeTruthy();
    expect(within(work).getByRole('button', { name: 'Пригласить →' })).toBeTruthy();
    expect(within(work).queryByText(/кабинет спросит/)).toBeNull();
  });

  it('совсем пустая карточка: «Заполнить концептуализацию →» слева; нет «Заданий нет» и «Плана работы нет»; приглашение офлайн-клиента остаётся', () => {
    const setClientTab = vi.fn();
    const { container } = render(<ClientOverviewTab selectedClient={client} detail={detailOf({ setClientTab })} />);
    expect(heads(container as HTMLElement)).toEqual(['Не в приложении']);
    expect(screen.queryByText('Заданий нет')).toBeNull();
    expect(screen.queryByText('Плана работы нет')).toBeNull();
    expect(container.querySelector('.ov2-formula')!.childElementCount).toBe(0);
    fireEvent.click(within(container.querySelector('.ov2-top') as HTMLElement).getByRole('button', { name: 'Заполнить концептуализацию →' }));
    expect(setClientTab).toHaveBeenCalledWith('concept');
    expect(within(container.querySelector('.ov2-work') as HTMLElement).getByText('Не в приложении')).toBeTruthy();
  });

  it('план ещё грузится — карточка не считается пустой, «Заполнить» не мигает', () => {
    plan.state = { items: null, failed: false };
    render(<ClientOverviewTab selectedClient={online} detail={detailOf()} />);
    expect(screen.queryByRole('button', { name: /Заполнить/ })).toBeNull();
  });

  it('заметка, задания, план, записи, сделанное: заголовки правой колонки в порядке ТЗ; клиент с приложением — без приглашения', () => {
    const w = [{ id: 'w1', kind: 'technique', refId: 'chairwork', modeIds: ['punitive_critic'], schemaIds: [], needIds: [], fields: {} }];
    plan.state = { items: [{ id: 1, status: 'active', text: 'Письмо Уязвимому Ребёнку' }, { id: 2, status: 'planned', text: 'Не показывать' }], failed: false };
    const { container } = render(<ClientOverviewTab selectedClient={online} detail={detailOf({
      localConcept: { goals: 'Меньше самокритики' },
      activeSchemaIds: ['abandonment', 'emotional_deprivation'],
      activeModeIds: ['vulnerable_child'],
      notes: [note(1, day(65), 'Текст заметки', w)],
      notesPage: { notes: [note(1, day(65), 'Текст заметки', w)], total: 1 },
      clientTasks: [task(1), task(2, { done: true, completedAt: `${day(1)}T10:00:00Z` })],
      clientHistory: [{ date: day(1), index: 7.5, ratings: {} }, { date: day(40), index: 5, ratings: {} }],
      clientDiary: [{ type: 'gratitude', date: day(2), excerpt: 'Спасибо за день' }],
    } as unknown as Partial<ClientDetail>)} />);
    const ov = container.querySelector('.tk-ov') as HTMLElement;
    expect(Array.from(ov.children).map((c) => c.className.split(' ')[0])).toEqual(['ov2-top', 'ov2-work', 'ov2-formula']);
    expect(heads(ov.querySelector('.ov2-top') as HTMLElement)).toEqual(['Цель терапии']);
    const work = ov.querySelector('.ov2-work') as HTMLElement;
    expect(heads(work)).toEqual(['Прошлая сессия', 'Задания', 'План', 'Между сессиями', 'Что было сделано']);
    expect([`${fmtDate(day(65))} · 2 месяца назад`, 'в работе'].map((t) => within(work).getByText(t).className)).toEqual(Array(2).fill('ds-list-sub ov2-sheet-sub'));
    expect(heads(ov.querySelector('.ov2-formula') as HTMLElement)).toEqual(['Схемы · 2', 'Режимы · 1']);
    expect(within(work).getByText('Текст заметки')).toBeTruthy();
    expect(within(work).getByText('Делали: Работа со стульями')).toBeTruthy();
    expect(within(work).getByText('Задание 1').closest('li')!.textContent).toContain('ждёт');
    expect(within(work).getByText('Задание 2').closest('li')!.textContent).toContain('сделано');
    expect(within(work).getByText('Письмо Уязвимому Ребёнку')).toBeTruthy();
    expect(within(work).queryByText('Не показывать')).toBeNull();
    expect(within(work).getByText(/Индекс с прошлой сессии: 5,0 → 7,5/)).toBeTruthy();
    expect(work.querySelector('.tk-entry .ds-list-title')!.textContent).toBe('Благодарность');
    expect(within(work).queryByText('Не в приложении')).toBeNull();
    expect(ov.querySelector('.ds-card, .ds-dot, .tone-tint, .tone-fill, .ds-chip')).toBeNull();
    expect(work.querySelector('.ov2-sheet-count')!.textContent).toBe('1');
    expect(screen.queryByText('Заданий нет')).toBeNull();
  });

  it('заметка без текста — только «Делали: …»; заданий нет — «Заданий нет»; плана нет — «Составить →» ведёт в «План»', () => {
    const setClientTab = vi.fn();
    const w = [{ id: 'w1', kind: 'technique', refId: 'chairwork', modeIds: [], schemaIds: [], needIds: [], fields: {} }];
    render(<ClientOverviewTab selectedClient={online} detail={detailOf({ setClientTab, notes: [note(1, day(0), '', w)] } as unknown as Partial<ClientDetail>)} />);
    expect(screen.getByText(`${fmtDate(day(0))} · сегодня`)).toBeTruthy();
    expect(screen.getByText('Делали: Работа со стульями')).toBeTruthy();
    expect(screen.getByText('Заданий нет')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Задания' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Составить →' }));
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
    const sec = screen.getByRole('heading', { name: 'Задания' }).closest('section') as HTMLElement;
    expect(sec.querySelectorAll('li')).toHaveLength(5);
    fireEvent.click(within(sec).getByRole('button', { name: 'ещё 2' }));
    expect(sec.querySelectorAll('li')).toHaveLength(7);
    expect(within(sec).queryByRole('button', { name: /^ещё/ })).toBeNull();
    expect(container.querySelector('.ov2-note')!.classList.contains('is-clamped')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Показать целиком' }));
    expect(container.querySelector('.ov2-note')!.classList.contains('is-clamped')).toBe(false);
    expect(screen.queryByRole('button', { name: 'Показать целиком' })).toBeNull();
  });

  it('приглашение раскрывается по клику: ссылка-приглашение и объяснение — только в раскрытом виде', async () => {
    render(<ClientOverviewTab selectedClient={client} detail={detailOf({ localConcept: { goals: 'Цель' } })} />);
    expect(screen.queryByText(/кабинет спросит/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Пригласить →' }));
    expect(await screen.findByRole('button', { name: 'Пригласить в приложение' })).toBeTruthy();
    expect(screen.getByText(/кабинет спросит/)).toBeTruthy();
  });

  // Раскрытие «О клиенте» живёт в detail (его пишет «⋯» шапки), поэтому здесь detail — с настоящим состоянием.
  const Stateful = ({ c }: { c: TherapyClientSummary }) => {
    const [opened, setOpened] = useState<ClientDetail['memoOpenedFor']>(null);
    return <ClientOverviewTab selectedClient={c} detail={detailOf({ memoOpenedFor: opened, setMemoOpenedFor: setOpened })} />;
  };

  it('заметка раскрыта в detail — поле «О клиенте» есть; стёрли и сохранили — остаётся раскрытым', () => {
    const withMemo = { ...client, memo: 'Работает врачом' } as unknown as TherapyClientSummary;
    const { rerender } = render(<Stateful c={withMemo} />);
    rerender(<Stateful c={{ ...withMemo, memo: null } as unknown as TherapyClientSummary} />);
    expect(screen.getByLabelText('О клиенте')).toBeTruthy();
  });

  it('заметка свёрнута — поля нет; шапка раскрыла её (memoOpenedFor = клиент) — поле на месте', () => {
    const { rerender } = render(<ClientOverviewTab selectedClient={client} detail={detailOf()} />);
    expect(screen.queryByLabelText('О клиенте')).toBeNull();
    rerender(<ClientOverviewTab selectedClient={client} detail={detailOf({ memoOpenedFor: client.telegramId })} />);
    expect(screen.getByLabelText('О клиенте')).toBeTruthy();
  });

  it('«Что было сделано»: пункт итогов и отметка «Делали сегодня» за тот же день — один раз; режим со словами клиента; «Журнал →» ведёт в «Задания»', () => {
    const setClientTab = vi.fn();
    const work = (id: string) => [{ id, kind: 'technique', refId: 'chairwork', modeIds: ['punitive_critic'], schemaIds: ['abandonment'], needIds: [], fields: {} }];
    render(<ClientOverviewTab selectedClient={client} detail={detailOf({
      setClientTab,
      notes: [{ id: 2, date: '2026-11-08', text: '', work: work('w2') }, { id: 1, date: '2026-11-01', text: 'Текст', work: work('w1') }],
      notesPage: { notes: [{ id: 2, date: '2026-11-08', text: '', work: work('w2') }, { id: 1, date: '2026-11-01', text: 'Текст', work: work('w1') }], total: 2 },
      localConcept: { modeLinks: [{ modeId: 'punitive_critic', alias: 'Судья', done: [{ techniqueId: 'chairwork', day: '2026-11-08' }] }] },
    } as unknown as Partial<ClientDetail>)} />);
    const block = screen.getByText('Что было сделано').closest('section') as HTMLElement;
    const row = block.querySelector('.tk-done-row') as HTMLElement;
    expect(block.querySelectorAll('.tk-done-row').length).toBe(1);
    expect(row.textContent).toContain('Работа со стульями');
    expect(row.textContent).toContain('2 раза · последний — ');
    expect(within(block).getByText('Судья (Карающий Критик) — 2 раза')).toBeTruthy();
    expect(within(block).getByText('Покинутость / Нестабильность — 2 раза')).toBeTruthy();
    expect(within(block).queryByText('Потребности')).toBeNull();
    fireEvent.click(within(block).getByRole('button', { name: 'Журнал →' }));
    expect(setClientTab).toHaveBeenCalledWith('tasks');
  });

  it('«Что было сделано» без пунктов и отметок — блока нет, объяснения нет', () => {
    render(<ClientOverviewTab selectedClient={online} detail={detailOf({ notes: [note(1, '2026-10-20', 'Текст')] } as unknown as Partial<ClientDetail>)} />);
    expect(screen.queryByText('Что было сделано')).toBeNull();
    expect(screen.queryByText(/пока пусто/)).toBeNull();
  });

  it('режим со словами клиента — «Судья (Карающий Критик)»; без слов — название', () => {
    render(<ClientOverviewTab selectedClient={client} detail={detailOf({
      activeModeIds: ['punitive_critic', 'vulnerable_child'],
      localConcept: { modeLinks: [{ modeId: 'punitive_critic', alias: 'Судья' }] },
    } as unknown as Partial<ClientDetail>)} />);
    expect(screen.getByText('Судья (Карающий Критик)')).toBeTruthy();
    expect(screen.getByText('Уязвимый Ребёнок')).toBeTruthy();
  });

  it('больше десяти названий — «ещё N» раскрывает остальные', () => {
    const ids = SCHEMA_DOMAINS.flatMap((d) => d.schemas.map((x) => x.id));
    render(<ClientOverviewTab selectedClient={client} detail={detailOf({ activeSchemaIds: ids })} />);
    const sec = screen.getByText(/^Схемы · /).closest('section') as HTMLElement;
    const total = Number(screen.getByText(/^Схемы · /).textContent!.split('· ')[1]);
    expect(total).toBeGreaterThan(10);
    expect(sec.querySelectorAll('li')).toHaveLength(10);
    fireEvent.click(within(sec).getByRole('button', { name: `ещё ${total - 10}` }));
    expect(sec.querySelectorAll('li')).toHaveLength(total);
    expect(within(sec).queryByRole('button', { name: /^ещё/ })).toBeNull();
  });

  it('режимов нет — секции «Режимы» нет, схемы на месте', () => {
    render(<ClientOverviewTab selectedClient={client} detail={detailOf({ activeSchemaIds: ['abandonment'], activeModeIds: [] })} />);
    expect(screen.getByText('Схемы · 1')).toBeTruthy();
    expect(screen.queryByText(/^Режимы · /)).toBeNull();
  });
});
