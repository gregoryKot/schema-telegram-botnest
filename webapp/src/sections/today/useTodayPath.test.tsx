// @vitest-environment jsdom
// Карточка пути после сохранённого плана ведёт сразу в план; с заданием терапевта её нет.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { useTodayPath } from './useTodayPath';
import { api } from '../../api';

vi.mock('../../api', () => ({
  api: { getJourney: vi.fn(), trackEvent: vi.fn().mockResolvedValue(undefined) },
  reportClientError: vi.fn(),
}));
vi.mock('../../components/path/PlanScreen', () => ({ PlanSheet: () => <p>лист плана</p> }));
afterEach(() => { cleanup(); localStorage.clear(); });

const nothing = () => {};
const therapist = () => { localStorage.setItem('therapy_contact_url', ''); localStorage.setItem('therapy_contact_name', 'терапевту'); };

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

  it('на экране задание терапевта — карточки нет, план открывается тихой ссылкой', async () => {
    done();
    render(<Probe hidden />);
    const link = await screen.findByRole('button', { name: 'Мой план на трудный день' });
    expect(link.className).toContain('ds-link');
    expect(screen.queryByText('Шаги пройдены')).toBeNull();
    fireEvent.click(link);
    expect(await screen.findByText('лист плана')).toBeTruthy();
  });

  it('подключён терапевт: ссылка на сохранённый план есть', async () => {
    therapist();
    done();
    render(<Probe />);
    expect(await screen.findByRole('button', { name: 'Мой план на трудный день' })).toBeTruthy();
  });

  it('подключён терапевт, плана нет — ничего', async () => {
    therapist();
    vi.mocked(api.getJourney).mockResolvedValue({ counts: { trackerDays: 9, cases: 5, selfAnswers: 3, hardDayPlan: false }, items: [] } as never);
    render(<Probe />);
    await waitFor(() => expect(api.getJourney).toHaveBeenCalled());
    await Promise.resolve();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
