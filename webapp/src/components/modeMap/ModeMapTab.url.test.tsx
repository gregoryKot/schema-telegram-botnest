// @vitest-environment jsdom
// Открытая карта в адресе карточки (`?map=`, clientObjectParam): открытие пишет, возврат к списку снимает,
// адрес открывает карту; карты нет — просто вкладка.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { ModeMapTab } from './ModeMapTab';

const listModeMaps = vi.fn();
const getModeMap = vi.fn();
vi.mock('../../api', () => ({
  api: { listModeMaps: (...a: unknown[]) => listModeMaps(...a), getModeMap: (...a: unknown[]) => getModeMap(...a), getConceptualization: () => Promise.resolve(null), trackEvent: vi.fn() },
  reportClientError: vi.fn(),
}));
vi.mock('../ModeMapViewer', () => ({ ModeMapReadOnly: ({ map }: { map: { title: string } }) => <div data-testid="viewer">{map.title}</div> }));
vi.mock('../ModeMapEditor', () => ({ ModeMapEditor: ({ mapId }: { mapId: number }) => <div data-testid="editor">{mapId}</div> }));

const MAPS = [1, 2].map((id) => ({ id, title: `Карта ${id}`, kind: 'free', createdAt: '2020-11-01T10:00:00Z', updatedAt: '2020-11-20T10:00:00Z', nodes: [], edges: [] }));

function Probe() { const l = useLocation(); return <output data-testid="loc">{l.pathname + l.search}</output>; }
const href = () => screen.getByTestId('loc').textContent;
async function renderAt(width: number, url: string) {
  window.innerWidth = width;
  await act(async () => { render(<MemoryRouter initialEntries={[url]}><ModeMapTab clientId={'42' as never} onOpenConcept={() => {}} /><Probe /></MemoryRouter>); });
}

beforeEach(() => {
  listModeMaps.mockResolvedValue(MAPS.map(({ nodes: _n, edges: _e, ...m }) => ({ ...m, nodeCount: 0 })));
  getModeMap.mockImplementation(async (id: number) => MAPS.find((m) => m.id === id));
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('?map= на телефоне', () => {
  it('адрес открывает карту; «Все карты» снимает параметр, тап по карте пишет его', async () => {
    await renderAt(390, '/cabinet/abcdefgh/maps?map=2');
    expect(screen.getByTestId('viewer').textContent).toBe('Карта 2');
    fireEvent.click(screen.getByRole('button', { name: 'Все карты' }));
    expect(href()).toBe('/cabinet/abcdefgh/maps');
    await act(async () => { fireEvent.click(screen.getByText('Карта 1')); });
    expect(href()).toBe('/cabinet/abcdefgh/maps?map=1');
  });

  it('карты нет — список и адрес без параметра', async () => {
    await renderAt(390, '/cabinet/abcdefgh/maps?map=99');
    expect(screen.queryByTestId('viewer')).toBeNull();
    expect(document.querySelectorAll('.mm2-sheet')).toHaveLength(2);
    expect(href()).toBe('/cabinet/abcdefgh/maps');
  });
});

describe('?map= на компьютере', () => {
  it('адрес открывает карту в редакторе; выбор другой карты пишет её в адрес', async () => {
    await renderAt(1200, '/cabinet/abcdefgh/maps?map=2');
    expect(screen.getByTestId('editor').textContent).toBe('2');
    await act(async () => { fireEvent.click(screen.getByText('Карта 1')); });
    expect(screen.getByTestId('editor').textContent).toBe('1');
    expect(href()).toBe('/cabinet/abcdefgh/maps?map=1');
  });

  it('карты нет — открыта первая, параметр снят', async () => {
    await renderAt(1200, '/cabinet/abcdefgh/maps?map=99');
    expect(screen.getByTestId('editor').textContent).toBe('1');
    expect(href()).toBe('/cabinet/abcdefgh/maps');
  });
});
