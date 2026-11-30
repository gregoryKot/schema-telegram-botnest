// @vitest-environment jsdom
// «Справочник» без клиента знает клиентов: блок «У клиентов» на листе режима и схемы, тап по имени — контекст клиента
// (плашка, событие), «×» — выход. Ошибка индекса листа не ломает.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GuideReference } from './GuideReference';
import { clientsWith } from '../../components/therapist/guide/guideClientsPick';

const h = vi.hoisted(() => ({
  getConceptIndex: vi.fn(), getTherapyClients: vi.fn(), trackEvent: vi.fn(), appendConceptualization: vi.fn(),
  getGuideMarks: vi.fn(() => Promise.resolve({ marks: [] })), getTherapyPlan: vi.fn(() => Promise.resolve([])),
}));
vi.mock('../../api', () => ({ api: h, reportClientError: vi.fn() }));

const clientRow = { telegramId: 7, name: 'Анна' };
const secondRow = { telegramId: 8, name: 'Борис' };
const index = { clients: [{ clientId: '7', modeIds: ['vulnerable_child'], schemaIds: ['failure'], concernIds: ['bpd'] }, { clientId: '8', modeIds: ['vulnerable_child'], schemaIds: [], concernIds: [] }] };

beforeEach(() => {
  vi.clearAllMocks();
  h.getConceptIndex.mockResolvedValue(index);
  h.getTherapyClients.mockResolvedValue([clientRow]);
  h.getGuideMarks.mockResolvedValue({ marks: [] });
  h.appendConceptualization.mockResolvedValue({});
});

const mount = () => render(<MemoryRouter><GuideReference onRetry={() => {}} /></MemoryRouter>);
const openMode = async (name: string) => {
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(name) }));
};

describe('clientsWith', () => {
  const list = [
    { id: 1 as never, name: 'А', modeIds: ['m'], schemaIds: [], concernIds: [] },
    { id: 2 as never, name: 'Б', modeIds: [], schemaIds: ['s'], concernIds: ['c'] },
  ];
  it('режим и схема ищутся по своим спискам', () => {
    expect(clientsWith(list, 'mode', 'm').map((c) => c.name)).toEqual(['А']);
    expect(clientsWith(list, 'schema', 's').map((c) => c.name)).toEqual(['Б']);
    expect(clientsWith(list, 'concern', 'c').map((c) => c.name)).toEqual(['Б']);
    expect(clientsWith(list, 'mode', 'x')).toEqual([]);
  });
});

describe('блок «У клиентов» в «Справочнике»', () => {
  it('у режима с клиентом блок есть; клиент без имени в списке пропущен', async () => {
    mount();
    await openMode('Уязвимый Ребёнок');
    const block = await screen.findByRole('region', { name: 'У клиентов' });
    expect(block.textContent).toContain('Анна');
    expect(block.querySelectorAll('button')).toHaveLength(1); // Анна есть, а добавить некому
  });

  it('у запроса с клиентом блок «У клиентов»; тап по имени — плашка и пометка, событие с kind concern', async () => {
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: 'Запросы' }));
    fireEvent.click(await screen.findByRole('button', { name: /Пограничное/ }));
    const block = await screen.findByRole('region', { name: 'У клиентов' });
    fireEvent.click(within(block).getByRole('button', { name: 'Анна' }));
    expect(await screen.findByText('Для клиента: Анна')).toBeTruthy();
    expect(screen.getByText('Есть в концептуализации Анна')).toBeTruthy();
    expect(h.trackEvent).toHaveBeenCalledWith('guide_client_context_open', { from: 'guide_clients', kind: 'concern' });
  });

  it('у режима без клиентов блок есть ради «+ Добавить клиенту», имён в нём нет', async () => {
    mount();
    await openMode('Здоровый Взрослый');
    const block = await screen.findByRole('region', { name: 'У клиентов' });
    expect(within(block).getAllByRole('button').map((b) => b.textContent)).toEqual(['+ Добавить клиенту']);
  });

  it('у терапевта нет клиентов — блока нет', async () => {
    h.getTherapyClients.mockResolvedValue([]);
    mount();
    await openMode('Здоровый Взрослый');
    await screen.findByRole('region', { name: 'Связано' });
    expect(screen.queryByRole('region', { name: 'У клиентов' })).toBeNull();
  });

  it('«+ Добавить клиенту»: выбор клиента дописывает запись, имя появляется в блоке, событие без клиента', async () => {
    h.getTherapyClients.mockResolvedValue([clientRow, secondRow]);
    mount();
    await openMode('Здоровый Взрослый');
    const block = await screen.findByRole('region', { name: 'У клиентов' });
    fireEvent.click(within(block).getByRole('button', { name: '+ Добавить клиенту' }));
    fireEvent.click(await screen.findByRole('button', { name: /Борис/ }));
    await waitFor(() => expect(h.appendConceptualization).toHaveBeenCalledWith(8, { modeIds: ['healthy_adult'] }));
    expect(h.trackEvent).toHaveBeenCalledWith('guide_concept_add', { kind: 'mode', from: 'clients_block' });
    await waitFor(() => expect(within(screen.getByRole('region', { name: 'У клиентов' })).getByRole('button', { name: 'Борис' })).toBeTruthy());
  });

  it('ошибка записи: клиент не добавлен, на листе сообщение', async () => {
    h.getTherapyClients.mockResolvedValue([clientRow, secondRow]);
    h.appendConceptualization.mockRejectedValue(new Error('x'));
    mount();
    await openMode('Здоровый Взрослый');
    fireEvent.click(within(await screen.findByRole('region', { name: 'У клиентов' })).getByRole('button', { name: '+ Добавить клиенту' }));
    fireEvent.click(await screen.findByRole('button', { name: /Борис/ }));
    expect((await screen.findByRole('alert')).textContent).toContain('Не удалось добавить');
    expect(h.trackEvent).not.toHaveBeenCalledWith('guide_concept_add', expect.anything());
  });

  it('в контексте клиента, у которого записи нет: кнопка в плашке дописывает её, плашка меняется', async () => {
    mount();
    await openMode('Уязвимый Ребёнок');
    fireEvent.click(await screen.findByRole('button', { name: 'Анна' }));
    const schemas = within(await screen.findByRole('region', { name: 'Схемы' }));
    const row = schemas.getAllByRole('button').find((b) => b.classList.contains('ds-list-row') && !b.querySelector('.gd-client-tag'))!;
    fireEvent.click(row);
    fireEvent.click(await screen.findByRole('button', { name: 'Добавить в концептуализацию' }));
    await waitFor(() => expect(h.appendConceptualization).toHaveBeenCalledWith(7, { schemaIds: [expect.any(String)] }));
    expect(h.trackEvent).toHaveBeenCalledWith('guide_concept_add', { kind: 'schema', from: 'badge' });
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Добавить в концептуализацию' })).toBeNull());
    expect(screen.getAllByText('Есть в концептуализации Анна')).toHaveLength(1);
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
    expect(within(screen.getByRole('region', { name: 'У клиентов' })).queryByRole('button', { name: 'Анна' })).toBeNull();
  });
});
