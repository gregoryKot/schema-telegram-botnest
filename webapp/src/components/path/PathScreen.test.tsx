// @vitest-environment jsdom
// «Мой путь»: состояния шагов, кнопка шага, план на пятом и лента.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PathScreen } from './PathScreen';
import { PathHeader } from './PathHeader';
import { api } from '../../api';

vi.mock('../../api', () => ({
  api: { getJourney: vi.fn(), trackEvent: vi.fn().mockResolvedValue(undefined) },
  reportClientError: vi.fn(),
}));
vi.mock('./NeedPersonLink', () => ({ NeedPersonLink: () => null }));
vi.mock('./PlanScreen', () => ({ PlanSheet: () => <p>лист плана</p> }));
vi.mock('../JourneySheet', () => ({ JourneySheet: () => <p>лист ленты</p> }));

const actions = { tracker: vi.fn(), case: vi.fn(), map: vi.fn() };
const journey = (counts: object) => vi.mocked(api.getJourney).mockResolvedValue({
  counts: { trackerDays: 4, cases: 0, selfAnswers: 0, hardDayPlan: false, ...counts },
  items: [{ type: 'tracker_day', at: '2026-01-01' }],
} as never);
const open = (withActions = true) =>
  render(<MemoryRouter><PathScreen onClose={vi.fn()} actions={withActions ? actions : undefined} /></MemoryRouter>);

beforeEach(() => { vi.clearAllMocks(); });
afterEach(cleanup);

describe('PathScreen', () => {
  it('текущий шаг отмечен, под ним — что нужно; кнопка ведёт дальше', async () => {
    journey({});
    open();
    expect(await screen.findByText('Нужно разобрать один трудный момент.')).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
    expect(screen.getAllByRole('listitem')[1].getAttribute('aria-current')).toBe('step');
    fireEvent.click(screen.getByRole('button', { name: 'Разобрать момент' }));
    await waitFor(() => expect(actions.case).toHaveBeenCalled());
  });

  it('открыли из шапки другого экрана — кнопки шага нет, лента есть', async () => {
    journey({});
    open(false);
    await screen.findByText('Нужно разобрать один трудный момент.');
    expect(screen.queryByRole('button', { name: 'Разобрать момент' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Лента записей' }));
    expect(await screen.findByText('лист ленты')).toBeTruthy();
  });

  it('пятый шаг — поле «Собрать план» и сводка сделанного', async () => {
    journey({ cases: 8, selfAnswers: 6 });
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'Собрать план' }));
    expect(await screen.findByText('лист плана')).toBeTruthy();
    expect(screen.getByText(/8 разобранных моментов · 6 ответов себе/)).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Не сейчас' })).toBeTruthy();
  });

  it('открыли из шапки листа плана — второй лист не открывается, путь закрывается', async () => {
    journey({ cases: 8, selfAnswers: 6 });
    render(<MemoryRouter><PathHeader onBack={vi.fn()} step={5} fromPlan /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Мой путь · 5 из 5' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Собрать план' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Лента записей' })).toBeNull());
    expect(screen.queryByText('лист плана')).toBeNull();
  });

  it('план сохранён — «Шаги пройдены» и «Открыть план»', async () => {
    journey({ hardDayPlan: true });
    open();
    expect(await screen.findByRole('button', { name: 'Открыть план' })).toBeTruthy();
    expect(screen.getByText('Шаги пройдены')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Не сейчас' })).toBeNull();
  });

  it('сбой загрузки — повтор, а не пустые шаги', async () => {
    vi.mocked(api.getJourney).mockRejectedValue(new Error('net'));
    open();
    expect(await screen.findByText('Не удалось загрузить путь')).toBeTruthy();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
});
