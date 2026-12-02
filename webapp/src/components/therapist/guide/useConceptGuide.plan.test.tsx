// @vitest-environment jsdom
// «В план» на плашке «Обычно в методе» схемы случая: хук с клиентом собирает заготовку рубрики и открывает лист
// выбора частей; пункт уходит в план этого клиента.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ConceptGuideHint } from '../../../../../shared/src/therapy/conceptGraph/ConceptGuideHint';
import { FIXTURE_VIEW } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide.fixture';
import type { UserId } from '../../../api';
import { useConceptGuide } from './useConceptGuide';

const h = vi.hoisted(() => ({ getTherapyPlan: vi.fn(() => Promise.resolve([])), createPlanItems: vi.fn(), getTherapyClients: vi.fn(), getTherapyPath: vi.fn(), trackEvent: vi.fn() }));
vi.mock('../../../api', () => ({ api: h, reportClientError: vi.fn() }));

const MODE = { kind: 'mode', id: 'vulnerable_child' } as const;
function Harness({ clientId }: { clientId?: UserId }) {
  const guide = useConceptGuide(clientId == null ? {} : { plan: { clientId } });
  return <>
    <ConceptGuideHint view={FIXTURE_VIEW} from={MODE} actions={guide.actions} />
    <button type="button" onClick={() => guide.actions.onOpenTechnique('chairwork')}>техника</button>
    {guide.sheets}
  </>;
}
function PickHarness() {
  const guide = useConceptGuide({ plan: {} });
  return <><button type="button" onClick={() => guide.actions.onOpenTechnique('chairwork')}>техника</button>{guide.sheets}</>;
}
const show = (clientId?: UserId) => render(<MemoryRouter><Harness clientId={clientId} /></MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  h.createPlanItems.mockResolvedValue({ items: [] });
  h.getTherapyPath.mockResolvedValue({ path: null });
  h.getTherapyClients.mockResolvedValue([]);
});

describe('useConceptGuide — «В план» с плашки', () => {
  it('«Между сессиями»: лист с названиями пунктов, пункт уходит клиенту со статьёй-источником', async () => {
    show(7 as UserId);
    fireEvent.click(screen.getByRole('button', { name: 'В план: Между сессиями' }));
    expect(screen.getByLabelText('Письмо себе')).toBeTruthy();
    expect(h.getTherapyClients).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Добавить в план' }));
    await waitFor(() => expect(h.createPlanItems).toHaveBeenCalledTimes(2));
    expect(h.createPlanItems.mock.calls.map((c) => c[0])).toEqual([
      { clientIds: ['7'], rubric: 'between', text: 'Письмо себе', sourceAddress: 'mode:vulnerable_child/betweenSessions' },
      { clientIds: ['7'], rubric: 'between', text: 'Встреча со своим маленьким Я', sourceAddress: 'mode:vulnerable_child/betweenSessions' },
    ]);
  });

  it('лист техники: «В план клиента» кладёт технику пунктом «На сессии» с адресом её сути', async () => {
    show(7 as UserId);
    fireEvent.click(screen.getByRole('button', { name: 'техника' }));
    fireEvent.click(await screen.findByRole('button', { name: 'В план клиента' }));
    fireEvent.click(screen.getByRole('button', { name: 'Добавить в план' }));
    await waitFor(() => expect(h.createPlanItems).toHaveBeenCalledWith({
      clientIds: ['7'], rubric: 'session', text: 'Работа со стульями', sourceAddress: 'technique:chairwork/summary',
    }));
  });

  it('лист техники без клиента («Справочник»): «В план клиента» открывает выбор клиентов', async () => {
    h.getTherapyClients.mockResolvedValue([]);
    render(<MemoryRouter><PickHarness /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'техника' }));
    fireEvent.click(await screen.findByRole('button', { name: 'В план клиента' }));
    await waitFor(() => expect(h.getTherapyClients).toHaveBeenCalled());
  });

  it('без `plan` кнопок «В план» на плашке нет', () => {
    show();
    expect(screen.queryByRole('button', { name: /^В план/ })).toBeNull();
  });
});
