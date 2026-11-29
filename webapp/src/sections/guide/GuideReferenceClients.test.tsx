// @vitest-environment jsdom
// «Справочник» без клиента знает клиентов: блок «У клиентов» на листе режима и схемы, тап по имени — контекст клиента
// (плашка, событие), «×» — выход. Ошибка индекса листа не ломает.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GuideReference } from './GuideReference';
import { clientsWith } from '../../components/therapist/guide/guideClientsPick';

const h = vi.hoisted(() => ({
  getConceptIndex: vi.fn(), getTherapyClients: vi.fn(), trackEvent: vi.fn(),
  getGuideMarks: vi.fn(() => Promise.resolve({ marks: [] })), getTherapyPlan: vi.fn(() => Promise.resolve([])),
}));
vi.mock('../../api', () => ({ api: h, reportClientError: vi.fn() }));

const clientRow = { telegramId: 7, name: 'Анна' };
const index = { clients: [{ clientId: '7', modeIds: ['vulnerable_child'], schemaIds: ['failure'] }, { clientId: '8', modeIds: ['vulnerable_child'], schemaIds: [] }] };

beforeEach(() => {
  vi.clearAllMocks();
  h.getConceptIndex.mockResolvedValue(index);
  h.getTherapyClients.mockResolvedValue([clientRow]);
  h.getGuideMarks.mockResolvedValue({ marks: [] });
});

const mount = () => render(<MemoryRouter><GuideReference onRetry={() => {}} /></MemoryRouter>);
const openMode = async (name: string) => {
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(name) }));
};

describe('clientsWith', () => {
  const list = [
    { id: 1 as never, name: 'А', modeIds: ['m'], schemaIds: [] },
    { id: 2 as never, name: 'Б', modeIds: [], schemaIds: ['s'] },
  ];
  it('режим и схема ищутся по своим спискам', () => {
    expect(clientsWith(list, 'mode', 'm').map((c) => c.name)).toEqual(['А']);
    expect(clientsWith(list, 'schema', 's').map((c) => c.name)).toEqual(['Б']);
    expect(clientsWith(list, 'mode', 'x')).toEqual([]);
  });
});

describe('блок «У клиентов» в «Справочнике»', () => {
  it('у режима с клиентом блок есть; клиент без имени в списке пропущен', async () => {
    mount();
    await openMode('Уязвимый Ребёнок');
    const block = await screen.findByRole('region', { name: 'У клиентов' });
    expect(block.textContent).toContain('Анна');
    expect(block.querySelectorAll('button')).toHaveLength(1);
  });

  it('у режима без клиентов блока нет', async () => {
    mount();
    await openMode('Здоровый Взрослый');
    await screen.findByRole('region', { name: 'Связано' });
    expect(screen.queryByRole('region', { name: 'У клиентов' })).toBeNull();
  });

  it('тап по имени: лист остаётся, плашка, событие; «×» возвращает блок', async () => {
    mount();
    await openMode('Уязвимый Ребёнок');
    fireEvent.click(await screen.findByRole('button', { name: 'Анна' }));
    expect(await screen.findByText('Для клиента: Анна')).toBeTruthy();
    expect(screen.getByText('Есть в концептуализации Анна')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'У клиентов' })).toBeNull();
    expect(h.trackEvent).toHaveBeenCalledWith('guide_client_context_open', { from: 'guide_clients', kind: 'mode' });
    await waitFor(() => expect(h.getGuideMarks).toHaveBeenCalledWith(7));
    fireEvent.click(screen.getByRole('button', { name: 'Выйти из контекста клиента' }));
    expect(await screen.findByRole('region', { name: 'У клиентов' })).toBeTruthy();
    expect(screen.queryByText('Для клиента: Анна')).toBeNull();
  });

  it('индекс не загрузился: лист открыт, блока нет', async () => {
    h.getConceptIndex.mockRejectedValue(new Error('x'));
    mount();
    await openMode('Уязвимый Ребёнок');
    await screen.findByRole('region', { name: 'Связано' });
    expect(screen.queryByRole('region', { name: 'У клиентов' })).toBeNull();
  });
});
