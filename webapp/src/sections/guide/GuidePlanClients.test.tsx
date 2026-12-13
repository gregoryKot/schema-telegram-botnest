// @vitest-environment jsdom
// «В плане у» на листе «Справочника» без клиента: у кого в плане пункт из этой записи (адрес — из concept-index),
// тап по имени — вкладка «План работы» карточки. Пункта ни у кого нет — строки нет.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { GuideReference } from './GuideReference';
import { clientsWithPlan } from '../../components/therapist/guide/guideClientsPick';

const h = vi.hoisted(() => ({
  getConceptIndex: vi.fn(), getTherapyClients: vi.fn(), trackEvent: vi.fn(),
  getGuideMarks: vi.fn(() => Promise.resolve({ marks: [] })), getTherapyPlan: vi.fn(() => Promise.resolve([])),
}));
vi.mock('../../api', () => ({ api: h, reportClientError: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  h.getTherapyClients.mockResolvedValue([{ telegramId: 7, name: 'Анна', urlCode: 'abcdefgh' }, { telegramId: 8, urlCode: 'aaaaaaaj', name: 'Борис' }, { telegramId: 9, urlCode: 'aaaaaaak', name: 'Вера' }]);
  h.getConceptIndex.mockResolvedValue({ clients: [
    { urlCode: 'abcdefgh', modeIds: [], schemaIds: [], concernIds: [], planSources: [{ sourceAddress: 'mode:vulnerable_child/cognitive', source: null }] },
    { urlCode: 'aaaaaaaj', modeIds: ['vulnerable_child'], schemaIds: [], concernIds: [], planSources: [] },
    // Пункт до адресов: источник тремя полями переводит shared (planItemAddress).
    { urlCode: 'aaaaaaak', modeIds: [], schemaIds: [], concernIds: [], planSources: [{ sourceAddress: null, source: { kind: 'mode', id: 'vulnerable_child', field: 'cognitive' } }] },
  ] });
});

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}
const mount = () => render(
  <MemoryRouter initialEntries={['/cabinet/guide']}>
    <Routes>
      <Route path="/cabinet/guide" element={<GuideReference onRetry={() => {}} />} />
      <Route path="*" element={<Where />} />
    </Routes>
  </MemoryRouter>,
);
const SLOW = { timeout: 8000 };
const openMode = async (group: string, name: string) => {
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(`^${group}`) }, SLOW));
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(`^${name}`) }, SLOW));
};

describe('clientsWithPlan', () => {
  it('ищет по записи справочника, вид важен', () => {
    const list = [{ id: 1 as never, name: 'А', modeIds: [], schemaIds: [], concernIds: [], planArticles: ['technique:chairwork'] }];
    expect(clientsWithPlan(list, 'technique', 'chairwork').map((c) => c.name)).toEqual(['А']);
    expect(clientsWithPlan(list, 'mode', 'chairwork')).toEqual([]);
  });
});

describe('«В плане у» в «Справочнике»', () => {
  it('у режима с пунктом плана — имя клиента; тап — вкладка «План работы» его карточки', async () => {
    mount();
    await openMode('Детские режимы', 'Уязвимый Ребёнок');
    const row = await screen.findByRole('region', { name: 'В плане у' }, SLOW);
    expect(within(row).getAllByRole('button').map((b) => b.textContent)).toEqual(['Анна', 'Вера']);
    fireEvent.click(within(row).getByRole('button', { name: 'Анна' }));
    expect((await screen.findByTestId('where', {}, SLOW)).textContent).toBe('/cabinet/abcdefgh/plan');
    expect(h.trackEvent).toHaveBeenCalledWith('guide_plan_client_open');
  });

  it('пункта из записи ни у кого нет — строки нет', async () => {
    mount();
    await openMode('Здоровые режимы', 'Здоровый Взрослый');
    await screen.findByRole('heading', { name: /Здоровый Взрослый/ }, SLOW);
    expect(screen.queryByRole('region', { name: 'В плане у' })).toBeNull();
  });
});
