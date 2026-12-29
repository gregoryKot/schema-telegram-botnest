// @vitest-environment jsdom
// Сервер отвечает 500: экраны клиента говорят о сбое и не выдают его за «терапевта нет» / «заданий нет».
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactElement } from 'react';

const server = vi.hoisted(() => ({ down: true, answers: {} as Record<string, unknown> }));
vi.mock('../api', () => ({
  api: new Proxy({}, {
    get: (_t, name: string) => () => server.down && name !== 'trackEvent' ? Promise.reject(new Error('500')) : Promise.resolve(name in server.answers ? server.answers[name] : []),
  }),
  reportClientError: vi.fn(),
}));
vi.mock('./practice/HereAndNowBlock', () => ({ HereAndNowBlock: () => null }));
import { TodaySection } from './TodaySection';
import { PracticeSection } from './PracticeSection';
import { MoreSection } from './MoreSection';
import { cacheClientRelation, cacheTherapistContact, getTherapistContact, hasConnectedTherapist } from '../../../shared/src/utils/therapistContact';

const TASK = {
  id: 7, userId: 1, assignedBy: 2, type: 'custom', text: 'Письмо Уязвимому Ребёнку', targetDays: null, needId: null,
  dueDate: null, done: null, completedAt: null, createdAt: '2026-08-01T00:00:00Z', doneToday: false,
};
const RELATION = { role: 'client', status: 'active', partnerName: 'Анна', code: null, nextSession: null, therapistChatUrl: 'https://t.me/x' };
const fn = () => vi.fn();
const show = (el: ReactElement) => render(<MemoryRouter>{el}</MemoryRouter>);
const today = () => show(<TodaySection needs={[]} ratings={{}} onOpenSchema={fn()} onOpenTracker={fn()} onOpenTaskTracker={fn()} onOpenChildhoodWheel={fn()} />);
const practice = () => show(<PracticeSection onOpenChildhoodWheel={fn()} onOpenPractices={fn()} onOpenPlans={fn()} onOpenTracker={fn()} />);
const more = (userRole?: 'CLIENT' | 'THERAPIST') => show(<MoreSection onNavigate={fn()} onOpenSchema={fn()} onOpenAdvanced={fn()} onOpenTracker={fn()} onOpenChildhoodWheel={fn()} userRole={userRole} />);
const repair = () => {
  server.down = false;
  server.answers = { getTasks: [TASK], getTherapyRelation: RELATION };
};
const retryIn = (text: RegExp) => within(screen.getByText(text).closest('[role="alert"]') as HTMLElement).getByRole('button', { name: 'Повторить' });

beforeEach(() => { localStorage.clear(); server.down = true; });
afterEach(cleanup);

describe('сервер не отвечает', () => {
  it('«Сегодня»: плашка о заданиях; повтор возвращает задание терапевта', async () => {
    today();
    await screen.findByText(/Задания не загрузились/);
    repair();
    fireEvent.click(retryIn(/Задания не загрузились/));
    await screen.findByText(/Письмо Уязвимому/);
    expect(screen.queryByText(/не загрузились/)).toBeNull();
  });

  it('«Практики»: одна плашка, без строки «Задания и цели» и моста к автору', async () => {
    practice();
    await screen.findByText(/Задания и связь с терапевтом не загрузились/);
    expect(screen.queryByText('Задания и цели')).toBeNull();
    expect(screen.queryByText('Специалист')).toBeNull();
    repair();
    fireEvent.click(retryIn(/не загрузились/));
    await screen.findByText('Задания и цели');
    await waitFor(() => expect(screen.queryByText(/не загрузились/)).toBeNull());
  });

  it('«Ещё»: вместо «Поговорить с кем-то» — плашка; повтор возвращает «Написать терапевту»', async () => {
    more();
    await screen.findByText(/Не удалось проверить связь/);
    expect(screen.queryByText('Поговорить с кем-то')).toBeNull();
    expect(screen.getByText('Мне очень плохо')).toBeTruthy();
    repair();
    fireEvent.click(retryIn(/Не удалось проверить связь/));
    expect((await screen.findByText('Написать терапевту')).closest('a')?.getAttribute('href')).toBe('https://t.me/x');
    expect(screen.queryByText(/Не удалось проверить связь/)).toBeNull();
  });

  it('«Ещё»: строка «Задания» при сбое остаётся и не обещает заданий от терапевта', async () => {
    more();
    await screen.findByText(/Не удалось проверить связь/);
    expect(screen.getByText('Задания')).toBeTruthy();
    expect(screen.queryByText('От терапевта и свои цели')).toBeNull();
  });

  it('«Ещё»: терапевт уже известен устройству — строка связи на месте, плашки нет', async () => {
    cacheClientRelation(RELATION);
    more('CLIENT');
    await new Promise(r => setTimeout(r, 20));
    expect(screen.getByText('Написать терапевту')).toBeTruthy();
    expect(screen.queryByText(/Не удалось проверить связь/)).toBeNull();
  });

  it('повтор снова упал: кнопка занята, пока он идёт, затем доступна; плашка на месте', async () => {
    more();
    await screen.findByText(/Не удалось проверить связь/);
    const button = retryIn(/Не удалось проверить связь/) as HTMLButtonElement;
    fireEvent.click(button);
    expect(button.disabled).toBe(true);
    await waitFor(() => expect(button.disabled).toBe(false));
    expect(screen.getByText(/Не удалось проверить связь/)).toBeTruthy();
  });

  it('«Практики» специалиста со своим терапевтом: контакт специалиста не затирается', async () => {
    cacheTherapistContact({ role: 'THERAPIST', partnerName: null, myId: null, myName: null });
    repair();
    practice();
    await screen.findByText('Задания и цели');
    await new Promise(r => setTimeout(r, 20));
    expect(getTherapistContact().isTherapist).toBe(true);
  });

  it('терапевта отключили: удачный ответ убирает прежнюю связь с устройства', async () => {
    cacheClientRelation(RELATION);
    repair();
    server.answers.getTherapyRelation = null;
    more('CLIENT');
    await waitFor(() => expect(hasConnectedTherapist()).toBe(false));
    expect(screen.queryByText('Написать терапевту')).toBeNull();
    expect(screen.getAllByText('Поговорить с кем-то').length).toBeGreaterThan(0);
  });

  it('«Ещё» терапевта: связь не запрашивается, плашки нет', async () => {
    more('THERAPIST');
    await new Promise(r => setTimeout(r, 20));
    expect(screen.queryByText(/Не удалось проверить связь/)).toBeNull();
  });
});
