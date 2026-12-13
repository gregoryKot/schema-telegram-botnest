// @vitest-environment jsdom
// «Справочник» без клиента знает клиентов: блок «У клиентов» на листе режима и схемы, тап по имени — контекст клиента
// (плашка, событие), «Выйти» — выход. Ошибка индекса листа не ломает. Баг с прода: добавленное в справочнике
// убирается там же — плашкой «Убрать из концептуализации» и «Убрать у клиента» в блоке; карточка узнаёт событием.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GuideReference } from './GuideReference';
import { clientsWith } from '../../components/therapist/guide/guideClientsPick';
import { CONCEPT_APPENDED_EVENT } from '../../components/modeMap/conceptAppendedEvent';

const h = vi.hoisted(() => ({
  getConceptIndex: vi.fn(), getTherapyClients: vi.fn(), trackEvent: vi.fn(), appendConceptualization: vi.fn(), removeFromConceptualization: vi.fn(),
  getGuideMarks: vi.fn(() => Promise.resolve({ marks: [] })), getTherapyPlan: vi.fn(() => Promise.resolve([])),
}));
vi.mock('../../api', () => ({ api: h, reportClientError: vi.fn() }));

const clientRow = { telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна' };
const secondRow = { telegramId: 8, urlCode: 'aaaaaaaj', name: 'Борис' };
const index = { clients: [{ urlCode: 'aaaaaaah', modeIds: ['vulnerable_child'], schemaIds: ['failure'], concernIds: ['bpd'] }, { urlCode: 'aaaaaaaj', modeIds: ['vulnerable_child'], schemaIds: [], concernIds: [] }] };

beforeEach(() => {
  vi.clearAllMocks();
  h.getConceptIndex.mockResolvedValue(index);
  h.getTherapyClients.mockResolvedValue([clientRow]);
  h.getGuideMarks.mockResolvedValue({ marks: [] });
  // Сервер-фейк: списки клиента из индекса, «добавить» и «убрать» меняют их и отвечают концептуализацией.
  const server = new Map(index.clients.map((c) => [c.urlCode, { modeIds: [...c.modeIds], schemaIds: [...c.schemaIds], concernIds: [...c.concernIds] }]));
  type Lists = { modeIds: string[]; schemaIds: string[]; concernIds: string[] };
  const write = (op: 'add' | 'remove') => async (code: string, body: Partial<Lists>) => {
    const cur = server.get(code) ?? { modeIds: [], schemaIds: [], concernIds: [] };
    const next = { ...cur };
    for (const f of ['modeIds', 'schemaIds', 'concernIds'] as const) {
      const ids = body[f] ?? [];
      next[f] = op === 'add' ? [...new Set([...cur[f], ...ids])] : cur[f].filter((x) => !ids.includes(x));
    }
    server.set(code, next);
    return next;
  };
  h.appendConceptualization.mockImplementation(write('add'));
  h.removeFromConceptualization.mockImplementation(write('remove'));
});

const mount = () => render(<MemoryRouter><GuideReference onRetry={() => {}} /></MemoryRouter>);
const GROUP: Record<string, string> = { 'Уязвимый Ребёнок': 'Детские режимы', 'Здоровый Взрослый': 'Здоровые режимы' };
// Запись видна только после тапа по карточке её группы. Первый поиск по роли в общем прогоне идёт по холодному
// большому списку и не укладывается в 1 с по умолчанию (флак в CI), поэтому ждём щедрее.
const SLOW = { timeout: 8000 };
const openMode = async (name: string) => {
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(`^${GROUP[name]}`) }, SLOW));
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(`^${name}`) }, SLOW));
};

describe('clientsWith', () => {
  const list = [
    { id: 1 as never, name: 'А', modeIds: ['m'], schemaIds: [], concernIds: [], planArticles: [] },
    { id: 2 as never, name: 'Б', modeIds: [], schemaIds: ['s'], concernIds: ['c'], planArticles: [] },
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
    // Анна есть, добавить некому; убрать — у Анны
    expect(within(block).getAllByRole('button').map((b) => b.textContent)).toEqual(['Анна', 'Убрать у клиента']);
  });

  it('у запроса с клиентом блок «У клиентов»; тап по имени — плашка и пометка, событие с kind concern', async () => {
    mount();
    fireEvent.click(await screen.findByRole('tab', { name: 'Запросы' }, SLOW));
    fireEvent.click(await screen.findByRole('button', { name: /Расстройства личности/ }, SLOW));
    fireEvent.click(await screen.findByRole('button', { name: /Пограничное/ }, SLOW));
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
    await waitFor(() => expect(h.appendConceptualization).toHaveBeenCalledWith('aaaaaaaj', { modeIds: ['healthy_adult'] }));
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
    await waitFor(() => expect(h.appendConceptualization).toHaveBeenCalledWith('aaaaaaah', { schemaIds: [expect.any(String)] }));
    expect(h.trackEvent).toHaveBeenCalledWith('guide_concept_add', { kind: 'schema', from: 'badge' });
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Добавить в концептуализацию' })).toBeNull());
    expect(screen.getAllByText('Есть в концептуализации Анна')).toHaveLength(1);
  });

  it('добавил в «Справочнике» → убрал там же: нет ни в концептуализации, ни в «У клиентов», карточка узнаёт событием', async () => {
    h.getTherapyClients.mockResolvedValue([clientRow, secondRow]);
    const seen: unknown[] = [];
    const on = (e: Event) => seen.push((e as CustomEvent).detail);
    window.addEventListener(CONCEPT_APPENDED_EVENT, on);
    mount();
    await openMode('Здоровый Взрослый');
    fireEvent.click(within(await screen.findByRole('region', { name: 'У клиентов' })).getByRole('button', { name: '+ Добавить клиенту' }));
    fireEvent.click(await screen.findByRole('button', { name: /Борис/ }));
    await waitFor(() => expect(within(screen.getByRole('region', { name: 'У клиентов' })).getByRole('button', { name: 'Борис' })).toBeTruthy());
    expect(seen).toEqual([{ clientId: 'aaaaaaaj', concept: expect.objectContaining({ modeIds: ['vulnerable_child', 'healthy_adult'] }) }]);
    await waitFor(() => expect(screen.queryByText('Кому добавить')).toBeNull());
    fireEvent.click(within(screen.getByRole('region', { name: 'У клиентов' })).getByRole('button', { name: 'Убрать у клиента' }));
    const sheet = (await screen.findByText('У кого убрать')).closest('.gd-page') as HTMLElement;
    fireEvent.click(within(sheet).getByRole('button', { name: /Борис/ }));
    await waitFor(() => expect(h.removeFromConceptualization).toHaveBeenCalledWith('aaaaaaaj', { modeIds: ['healthy_adult'] }));
    expect(h.trackEvent).toHaveBeenCalledWith('guide_concept_remove', { kind: 'mode', from: 'clients_block' });
    await waitFor(() => expect(within(screen.getByRole('region', { name: 'У клиентов' })).queryByRole('button', { name: 'Борис' })).toBeNull());
    expect(seen[1]).toEqual({ clientId: 'aaaaaaaj', concept: expect.objectContaining({ modeIds: ['vulnerable_child'] }) });
    window.removeEventListener(CONCEPT_APPENDED_EVENT, on);
  });

  it('в контексте клиента запись есть: «Убрать из концептуализации» снимает её, плашка предлагает добавить', async () => {
    mount();
    await openMode('Уязвимый Ребёнок');
    fireEvent.click(await screen.findByRole('button', { name: 'Анна' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Убрать из концептуализации' }));
    await waitFor(() => expect(h.removeFromConceptualization).toHaveBeenCalledWith('aaaaaaah', { modeIds: ['vulnerable_child'] }));
    expect(h.trackEvent).toHaveBeenCalledWith('guide_concept_remove', { kind: 'mode', from: 'badge' });
    expect(await screen.findByRole('button', { name: 'Добавить в концептуализацию' })).toBeTruthy();
    expect(screen.queryByText('Есть в концептуализации Анна')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Выйти из контекста клиента' }));
    const block = await screen.findByRole('region', { name: 'У клиентов' });
    expect(within(block).queryByRole('button', { name: 'Анна' })).toBeNull();
  });

  it('ошибка снятия: запись остаётся, сообщение на плашке', async () => {
    h.removeFromConceptualization.mockRejectedValue(new Error('x'));
    mount();
    await openMode('Уязвимый Ребёнок');
    fireEvent.click(await screen.findByRole('button', { name: 'Анна' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Убрать из концептуализации' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Не удалось убрать');
    expect(screen.getByText('Есть в концептуализации Анна')).toBeTruthy();
  });

  it('тап по имени: лист остаётся, плашка, событие; «Выйти» возвращает блок', async () => {
    mount();
    await openMode('Уязвимый Ребёнок');
    fireEvent.click(await screen.findByRole('button', { name: 'Анна' }));
    expect(await screen.findByText('Для клиента: Анна')).toBeTruthy();
    expect(screen.getByText('Есть в концептуализации Анна')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'У клиентов' })).toBeNull();
    expect(h.trackEvent).toHaveBeenCalledWith('guide_client_context_open', { from: 'guide_clients', kind: 'mode' });
    await waitFor(() => expect(h.getGuideMarks).toHaveBeenCalledWith('aaaaaaah'));
    const leave = screen.getByRole('button', { name: 'Выйти из контекста клиента' });
    expect(leave.textContent).toBe('Выйти'); // не «×»: его принимали за «удалить у клиента»
    fireEvent.click(leave);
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
