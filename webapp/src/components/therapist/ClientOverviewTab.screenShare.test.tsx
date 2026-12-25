// @vitest-environment jsdom
// «Показ экрана» на карточке клиента (живой проход 2026-12-25): экран видит сам клиент — личных заметок
// терапевта на «Обзоре» нет ни текстом, ни намёком. Проверки по тексту, а не по разметке вкладки.
import { useState } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { TherapyClientSummary } from '../../api';
import { todayStr } from '../../utils/format';
import { setScreenShare } from '../appShell/screenShareMode';
import { makeClientDetail } from './clientDetail.test-helpers';
import { ClientHeader } from './ClientHeader';
import { ClientOverviewTab } from './ClientOverviewTab';
import type { ClientDetail } from './clientSheetTypes';

vi.mock('./plan/usePlanItems', () => ({ usePlanItems: () => ({ items: [], failed: false }) }));
vi.mock('./plan/path/usePath', () => ({ usePath: () => ({ path: null }) }));
vi.mock('../../api', async (orig) => {
  const mod = await orig<typeof import('../../api')>();
  return { ...mod, api: { ...mod.api, getTherapyInvites: vi.fn().mockResolvedValue([]) } };
});
afterEach(() => { cleanup(); setScreenShare(false); localStorage.clear(); });

const WORK = [{ id: 'w1', kind: 'technique', refId: 'chairwork', modeIds: [], schemaIds: [], needIds: [], fields: {} }];
const note = (work?: unknown) => ({ id: 1, therapistId: 1, clientId: 7, date: todayStr(), text: 'Злится на меня', work, createdAt: `${todayStr()}T10:00:00Z` });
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
  it('текст прошлой заметки и «О клиенте» скрыты сразу, «Делали» и цель остаются; выключили — вернулись', () => {
    card('подозреваю нарциссизм', { notes: [note(WORK)], localConcept: { goals: 'Меньше самокритики' } });
    expect(screen.getByText('Злится на меня')).toBeTruthy();
    expect(screen.getByText('О клиенте')).toBeTruthy();
    share(true);
    expect(screen.queryByText('Злится на меня')).toBeNull();
    expect(screen.queryByText('О клиенте')).toBeNull();
    expect(screen.queryByText('есть заметка')).toBeNull();
    expect(screen.getByText(/^Делали:/)).toBeTruthy();
    expect(screen.getByText('Меньше самокритики')).toBeTruthy();
    share(false);
    expect(screen.getByText('Злится на меня')).toBeTruthy();
    expect(screen.getByText('О клиенте')).toBeTruthy();
  });

  it('в заметке один текст — раздела «Прошлая сессия» нет: пустой лист выдал бы, что скрыто', () => {
    share(true);
    card(null, { notes: [note()] });
    expect(screen.queryByText('Прошлая сессия')).toBeNull();
  });

  it('пустой «Обзор»: заметки «О клиенте» тоже нет, в «⋯» её не предлагают', () => {
    share(true);
    card('подозреваю нарциссизм');
    expect(screen.queryByText('О клиенте')).toBeNull();
    cleanup();
    card(null);
    expect(menu()).not.toContain('Добавить о клиенте');
  });

  it('недописанная заметка переживает показ', () => {
    card('рисует', { localConcept: { goals: 'Опора' } });
    fireEvent.click(screen.getByRole('button', { name: /О клиенте/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'О клиенте' }), { target: { value: 'рисует и бегает' } });
    share(true);
    expect(screen.queryByRole('textbox', { name: 'О клиенте' })).toBeNull();
    share(false);
    expect((screen.getByRole('textbox', { name: 'О клиенте' }) as HTMLTextAreaElement).value).toBe('рисует и бегает');
  });
});
