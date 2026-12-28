// @vitest-environment jsdom
// Карточка пути после сохранённого плана ведёт сразу в план; с заданием терапевта её нет.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { useTodayPath } from './useTodayPath';
import { api } from '../../api';

vi.mock('../../api', () => ({
  api: { getJourney: vi.fn(), trackEvent: vi.fn().mockResolvedValue(undefined) },
  reportClientError: vi.fn(),
}));
vi.mock('../../components/path/PlanScreen', () => ({ PlanSheet: () => <p>лист плана</p> }));
afterEach(cleanup);

const nothing = () => {};

function Probe({ hidden = false }: { hidden?: boolean }) {
  const path = useTodayPath({ hidden, onTracker: nothing, onCase: nothing, onMap: nothing });
  return <>{path.card}{path.layer}</>;
}

describe('useTodayPath', () => {
  const done = () => vi.mocked(api.getJourney).mockResolvedValue({
    counts: { trackerDays: 9, cases: 5, selfAnswers: 3, hardDayPlan: true }, items: [],
  } as never);

  it('план сохранён — «Шаги пройдены», тап открывает план', async () => {
    done();
    render(<Probe />);
    fireEvent.click(await screen.findByRole('button', { name: /Мой план на трудный день/ }));
    expect(await screen.findByText('лист плана')).toBeTruthy();
  });

  it('на экране задание терапевта — карточки нет', async () => {
    done();
    render(<Probe hidden />);
    await Promise.resolve();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
