// @vitest-environment jsdom
// «Показ экрана» на карточке клиента (живой проход 2026-12-25): экран видит сам клиент — личных заметок
// терапевта на «Обзоре» нет ни текстом, ни намёком. Проверки по тексту, а не по разметке вкладки.
import { useState } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { TherapyClientSummary } from '../../api';
import { todayStr } from '../../utils/format';
import { shiftCalendarDay } from '../../../../shared/src/utils/calendarDate';
import { setScreenShare } from '../appShell/screenShareMode';
import { buildConcernGuides } from '../../../../shared/src/schemaTherapy/guide/concerns/all';
import { makeClientDetail } from './clientDetail.test-helpers';
import { ClientHeader } from './ClientHeader';
import { ClientOverviewTab } from './ClientOverviewTab';
import type { ClientDetail } from './clientSheetTypes';

const plan = vi.hoisted(() => ({ items: [] as unknown[] }));
vi.mock('./plan/usePlanItems', () => ({ usePlanItems: () => ({ items: plan.items, failed: false }) }));
vi.mock('../../api', async (orig) => {
  const mod = await orig<typeof import('../../api')>();
  return { ...mod, api: { ...mod.api, getTherapyInvites: vi.fn().mockResolvedValue([]) } };
});
afterEach(() => { cleanup(); setScreenShare(false); localStorage.clear(); plan.items = []; });

const WORK = [{ id: 'w1', kind: 'technique', refId: 'chairwork', modeIds: [], schemaIds: [], needIds: [], fields: {} }];
const day = (ago: number) => shiftCalendarDay(todayStr(), -ago);
const note = (work?: unknown) => ({ id: 1, therapistId: 1, clientId: 7, date: day(7), text: 'Злится на меня', work, createdAt: `${day(7)}T10:00:00Z` });
const CONCEPT = { currentProblems: 'Мой запрос', goals: 'Моя цель', modeIds: ['punitive_critic'], modeLinks: [{ modeId: 'punitive_critic', alias: 'Мой Судья' }] };
const CLIENT_DATA = {
  clientTasks: [{ id: 1, type: 'custom', text: 'Задание', done: null, completedAt: null, dueDate: day(1), createdAt: '2026-11-01T10:00:00Z' }],
  clientDiary: [{ type: 'gratitude', date: day(2), excerpt: 'Запись клиента' }],
  clientHistory: [{ date: day(6), index: 4, ratings: {} }, { date: day(1), index: 7, ratings: {} }],
};
const client = (memo: string | null) =>
  ({ telegramId: 7, urlCode: 'aaaaaaah', offline: false, name: 'Анна', clientAlias: null, memo, streak: 0, meetingDays: [], nextSession: null }) as unknown as TherapyClientSummary;

function Card({ memo, over }: { memo: string | null; over: Record<string, unknown> }) {
  const [memoOpenedFor, setMemoOpenedFor] = useState<string | null>(null);
  const detail = makeClientDetail({ ...over, memoOpenedFor, setMemoOpenedFor } as unknown as Partial<ClientDetail>);
  return (
    <MemoryRouter>
      <ClientHeader selectedClient={client(memo)} detail={detail} switchView={vi.fn()} />
      <ClientOverviewTab selectedClient={client(memo)} detail={detail} />
    </MemoryRouter>
  );
}
const card = (memo: string | null, over: Record<string, unknown> = {}) => render(<Card memo={memo} over={over} />);
const share = (on: boolean) => act(() => setScreenShare(on));
const menu = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Действия с карточкой' }));
  return screen.getAllByRole('menuitem').map((el) => el.textContent);
};

describe('«Обзор» при показе экрана', () => {
  const full = () => {
    plan.items = [{ id: 1, status: 'active', text: 'Мой пункт плана' }];
    return card('подозреваю нарциссизм', { notes: [note(WORK)], localConcept: CONCEPT, activeModeIds: CONCEPT.modeIds, ...CLIENT_DATA });
  };
  const PRIVATE = /Мой запрос|Мой Судья|Моя цель|Мой пункт|Злится|нарциссизм|О клиенте|В прошлый раз|Сегодня|Дальше|Цель|Путь|Делали/;
  const overview = () => document.querySelector('.tk-ov') as HTMLElement;

  it('записей терапевта нет ни текстом, ни кнопками; данные клиента остаются; выключили — вернулись', () => {
    full();
    for (const text of ['Мой запрос', 'Мой Судья', 'Злится на меня', 'Мой пункт плана']) expect(screen.getByText(text)).toBeTruthy();
    share(true);
    expect(overview().textContent).not.toMatch(PRIVATE);
    expect(overview().innerHTML).not.toMatch(/нарциссизм|Мой Судья/); // и в aria-label тоже
    for (const text of ['С прошлой встречи', 'Стало лучше', '«Запись клиента»', 'Записи']) expect(within(overview()).getByText(text)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Задания' })).toBeTruthy(); // без просрочки: смотрит сам клиент
    expect(overview().querySelector('.ov-who')!.hasAttribute('hidden')).toBe(true);
    share(false);
    for (const text of ['Мой запрос', 'Мой Судья', 'Злится на меня', 'Мой пункт плана', 'Цель', 'Путь']) expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByRole('button', { name: /О клиенте/ })).toBeTruthy();
  });

  it('клиенту показывать нечего из дорожки — ни пустого списка, ни линии', () => {
    share(true);
    card(null, { notes: [note()], localConcept: CONCEPT });
    expect(overview().querySelector('.ov-seq')).toBeNull();
    expect(overview().textContent).not.toMatch(PRIVATE);
  });

  it('новый клиент: заметки «О клиенте» тоже нет, в «⋯» её не предлагают', () => {
    share(true);
    card('подозреваю нарциссизм');
    expect(screen.queryByText(/О клиенте|нарциссизм/)).toBeNull();
    cleanup();
    card(null);
    expect(menu()).not.toContain('Добавить о клиенте');
  });

  it('запроса словами нет — названы отмеченные запросы; при показе экрана их нет', async () => {
    const name = buildConcernGuides((a) => a).find((c) => c.id === 'bpd')!.name;
    card(null, { activeConcernIds: ['bpd'] });
    expect(await screen.findByText(name)).toBeTruthy();
    share(true);
    expect(screen.queryByText(name)).toBeNull();
  });

  it('недописанная заметка переживает показ', () => {
    card('рисует', { localConcept: { goals: 'Опора' } });
    fireEvent.click(screen.getByRole('button', { name: /О клиенте/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Изменить' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'О клиенте' }), { target: { value: 'рисует и бегает' } });
    share(true);
    expect(screen.queryByRole('textbox', { name: 'О клиенте' })).toBeNull();
    share(false);
    expect((screen.getByRole('textbox', { name: 'О клиенте' }) as HTMLTextAreaElement).value).toBe('рисует и бегает');
  });
});
